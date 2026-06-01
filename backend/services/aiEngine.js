const { GoogleGenerativeAI } = require('@google/generative-ai');

// ============================================================
// Helper functions
// ============================================================

/**
 * Convert "HH:MM" string to total minutes since midnight.
 * @param {string} timeStr - e.g. "09:00"
 * @returns {number} - e.g. 540
 */
function timeToMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Convert total minutes since midnight to "HH:MM" string.
 * @param {number} mins - e.g. 540
 * @returns {string} - e.g. "09:00"
 */
function minutesToTime(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Calculate total available minutes from an array of time windows.
 * @param {Array<{start:string, end:string}>} timeWindows
 * @returns {number}
 */
function getTotalAvailableMinutes(timeWindows) {
  let total = 0;
  for (const tw of timeWindows) {
    total += timeToMinutes(tw.end) - timeToMinutes(tw.start);
  }
  return total;
}

/**
 * Return the effective routine (timeWindows + numberOfBreaks) for a given user and date.
 * If the user has a currentOverride whose date matches the target date, use it.
 * Otherwise use the generalRoutine for that weekday.
 * @param {object} user - User document (or in-memory mock)
 * @param {Date|string} date - The target date
 * @returns {{ timeWindows: Array, numberOfBreaks: number }}
 */
function getEffectiveRoutine(user, date) {
  const targetDate = new Date(date);
  const prefs = user.preferences;

  // Check if override matches the target date
  if (prefs.currentOverride && prefs.currentOverride.date) {
    const overrideDate = new Date(prefs.currentOverride.date);
    if (
      overrideDate.getUTCFullYear() === targetDate.getUTCFullYear() &&
      overrideDate.getUTCMonth() === targetDate.getUTCMonth() &&
      overrideDate.getUTCDate() === targetDate.getUTCDate()
    ) {
      return {
        timeWindows: prefs.currentOverride.timeWindows || [],
        numberOfBreaks: prefs.currentOverride.numberOfBreaks || 0
      };
    }
  }

  // Fall back to general routine for the weekday
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayName = dayNames[targetDate.getUTCDay()];
  const dayRoutine = prefs.generalRoutine[dayName];

  if (!dayRoutine) {
    return { timeWindows: [], numberOfBreaks: 0 };
  }

  return {
    timeWindows: dayRoutine.timeWindows || [],
    numberOfBreaks: dayRoutine.numberOfBreaks || 0
  };
}

// ============================================================
// Constraint Solver — generateOptimizedSchedule
// ============================================================

/**
 * Pure algorithmic constraint solver that fits tasks into time windows
 * with evenly distributed breaks.
 *
 * @param {Array} tasks - Array of task objects (must have: _id, title, estimatedMinutes, priority, subject)
 * @param {Array<{start:string, end:string}>} timeWindows - Available time windows
 * @param {number} numberOfBreaks - How many breaks to distribute
 * @returns {{ blocks: Array, warnings: string[] }}
 */
function generateOptimizedSchedule(tasks, timeWindows, numberOfBreaks) {
  const warnings = [];
  const blocks = [];

  if (!timeWindows || timeWindows.length === 0) {
    warnings.push('No time windows available for this day.');
    return { blocks, warnings };
  }

  if (!tasks || tasks.length === 0) {
    warnings.push('No tasks to schedule.');
    return { blocks, warnings };
  }

  const BREAK_DURATION = 15; // minutes per break
  const totalAvailable = getTotalAvailableMinutes(timeWindows);
  const totalBreakMinutes = numberOfBreaks * BREAK_DURATION;
  const studyMinutes = totalAvailable - totalBreakMinutes;

  if (studyMinutes <= 0) {
    warnings.push('Not enough time after accounting for breaks.');
    return { blocks, warnings };
  }

  // Sort tasks by priority descending (highest first), then by deadline ascending
  const sortedTasks = [...tasks].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return new Date(a.deadline) - new Date(b.deadline);
  });

  // Determine which tasks fit — Overflow Rule A: drop lowest-priority tasks
  let totalTaskMinutes = sortedTasks.reduce((sum, t) => sum + (t.estimatedMinutes || 60), 0);
  const scheduledTasks = [];

  if (totalTaskMinutes <= studyMinutes) {
    // All tasks fit
    scheduledTasks.push(...sortedTasks);
  } else {
    // Need to drop tasks — start from highest priority, add until we can't
    let accumulated = 0;
    const remaining = [];

    for (const task of sortedTasks) {
      const taskDuration = task.estimatedMinutes || 60;
      if (accumulated + taskDuration <= studyMinutes) {
        scheduledTasks.push(task);
        accumulated += taskDuration;
      } else {
        remaining.push(task);
      }
    }

    // Overflow Rule B: check if dropped tasks have same priority as last scheduled
    if (remaining.length > 0) {
      const lowestScheduledPriority = scheduledTasks.length > 0
        ? scheduledTasks[scheduledTasks.length - 1].priority
        : null;

      const equalPriorityDropped = remaining.filter(t => t.priority === lowestScheduledPriority);
      if (equalPriorityDropped.length > 0) {
        warnings.push('Not possible to schedule within the timeline — some tasks with equal priority had to be dropped.');
      } else {
        const droppedNames = remaining.map(t => t.title).join(', ');
        warnings.push(`Dropped lower-priority tasks to fit time: ${droppedNames}`);
      }
    }
  }

  if (scheduledTasks.length === 0) {
    warnings.push('No tasks could be scheduled in the available time.');
    return { blocks, warnings };
  }

  // Determine break positions — distribute evenly among study blocks
  // If we have N tasks, we insert breaks between them as evenly as possible
  const totalStudyBlocks = scheduledTasks.length;
  const breakPositions = new Set(); // indices after which to insert a break

  if (numberOfBreaks > 0 && totalStudyBlocks > 1) {
    // Distribute breaks evenly
    const interval = totalStudyBlocks / (numberOfBreaks + 1);
    for (let i = 1; i <= numberOfBreaks; i++) {
      const pos = Math.round(interval * i) - 1; // after this task index
      if (pos >= 0 && pos < totalStudyBlocks - 1) {
        breakPositions.add(pos);
      }
    }
  } else if (numberOfBreaks > 0 && totalStudyBlocks === 1) {
    // Only one study block but breaks requested — skip breaks or put one after if there's room
    // We'll just add a break after the single task if time permits
    breakPositions.add(0);
  }

  // Build timeline by filling time windows sequentially
  let currentWindowIdx = 0;
  let currentMinute = timeToMinutes(timeWindows[0].start);
  let windowEnd = timeToMinutes(timeWindows[0].end);

  /**
   * Advance to the next time window. Returns false if no more windows.
   */
  function advanceWindow() {
    currentWindowIdx++;
    if (currentWindowIdx >= timeWindows.length) return false;
    currentMinute = timeToMinutes(timeWindows[currentWindowIdx].start);
    windowEnd = timeToMinutes(timeWindows[currentWindowIdx].end);
    return true;
  }

  /**
   * Allocate a block of given duration starting from currentMinute.
   * May span across time windows if needed.
   * Returns the startTime and endTime strings, or null if no room.
   */
  function allocate(duration) {
    let remaining = duration;
    let startStr = null;

    while (remaining > 0) {
      if (currentWindowIdx >= timeWindows.length) return null;

      if (startStr === null) {
        startStr = minutesToTime(currentMinute);
      }

      const availableInWindow = windowEnd - currentMinute;

      if (availableInWindow <= 0) {
        if (!advanceWindow()) return null;
        continue;
      }

      if (availableInWindow >= remaining) {
        currentMinute += remaining;
        remaining = 0;
      } else {
        remaining -= availableInWindow;
        if (!advanceWindow()) {
          // Ran out of windows, partial block
          remaining = 0; // accept what we have
        }
      }
    }

    return { start: startStr, end: minutesToTime(currentMinute) };
  }

  // Place study blocks and breaks
  for (let i = 0; i < scheduledTasks.length; i++) {
    const task = scheduledTasks[i];
    const duration = task.estimatedMinutes || 60;

    const slot = allocate(duration);
    if (!slot) {
      warnings.push(`Could not fit task: ${task.title}`);
      continue;
    }

    blocks.push({
      type: 'study',
      startTime: slot.start,
      endTime: slot.end,
      task: task._id || null,
      subject: task.subject?._id || task.subject || null,
      label: task.title,
      completed: false
    });

    // Insert break after this task if scheduled
    if (breakPositions.has(i)) {
      const breakSlot = allocate(BREAK_DURATION);
      if (breakSlot) {
        blocks.push({
          type: 'break',
          startTime: breakSlot.start,
          endTime: breakSlot.end,
          task: null,
          subject: null,
          label: 'Break',
          completed: false
        });
      }
    }
  }

  return { blocks, warnings };
}

// ============================================================
// AI Decomposition — decomposeWithAI
// ============================================================

/**
 * Uses Google Gemini to break down a natural language study goal
 * into structured subjects and tasks.
 *
 * @param {string} prompt - Natural language study goal
 * @param {string} apiKey - User's Gemini API key
 * @returns {Promise<{subjects: Array, tasks: Array}>}
 */
async function decomposeWithAI(prompt, apiKey) {
  if (!apiKey) {
    throw new Error('Gemini API key is required. Please set your API key in preferences.');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const systemPrompt = `You are a study planning assistant. The user will describe their study goals or what they need to learn/prepare for. Your job is to break this down into:

1. Subjects — the distinct topics/courses involved
2. Tasks — specific study activities with time estimates

IMPORTANT: You MUST respond with ONLY valid JSON, no markdown fences, no extra text. Use this exact structure:
{
  "subjects": [
    { "name": "Subject Name", "color": "#hex_color", "difficulty": 1-5 }
  ],
  "tasks": [
    {
      "subjectName": "Subject Name",
      "title": "Specific task description",
      "description": "More details about what to study",
      "estimatedMinutes": 60,
      "priority": 1-5,
      "deadline": "YYYY-MM-DD"
    }
  ]
}

Guidelines:
- Break large topics into manageable 30-90 minute tasks
- Assign higher priority (4-5) to foundational or urgent topics
- Use sensible colors for subjects (e.g. blue for math, green for science)
- Set deadlines relative to today if the user doesn't specify
- Be specific in task titles (not "Study Math" but "Practice Integration by Parts")
- difficulty 1=easy, 5=very hard
- priority 1=low, 5=critical`;

  const result = await model.generateContent([
    { text: systemPrompt },
    { text: `Today's date is ${new Date().toISOString().split('T')[0]}. Here is the user's study goal:\n\n${prompt}` }
  ]);

  const responseText = result.response.text();

  // Clean up the response — remove markdown code fences if present
  let cleaned = responseText.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  cleaned = cleaned.trim();

  try {
    const parsed = JSON.parse(cleaned);
    return {
      subjects: parsed.subjects || [],
      tasks: parsed.tasks || []
    };
  } catch (parseErr) {
    throw new Error(`Failed to parse AI response as JSON: ${parseErr.message}. Raw response: ${responseText.substring(0, 500)}`);
  }
}

// ============================================================
// Exports
// ============================================================

module.exports = {
  decomposeWithAI,
  generateOptimizedSchedule,
  timeToMinutes,
  minutesToTime,
  getTotalAvailableMinutes,
  getEffectiveRoutine
};
