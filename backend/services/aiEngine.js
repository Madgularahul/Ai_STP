/**
 * AI Scheduling & Recommendation Engine
 * Computes study priority scores and distributes tasks into study slots.
 */

// Helper: Calculate days between two dates
const getDaysUntil = (deadlineDate) => {
  const diffTime = new Date(deadlineDate) - new Date();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays <= 0 ? 0.5 : diffDays; // min half day to avoid division by zero or negative
};

// Priority Multiplier
const PRIORITY_MULTIPLIER = {
  high: 3,
  medium: 2,
  low: 1
};

/**
 * Ranks all uncompleted tasks by an intelligence urgency/importance heuristic
 */
const rankTasks = (tasks, subjects) => {
  const subjectMap = subjects.reduce((acc, sub) => {
    acc[sub._id.toString()] = sub;
    return acc;
  }, {});

  return tasks
    .filter(task => !task.completed)
    .map(task => {
      const subject = subjectMap[task.subject.toString()] || { difficulty: 3, name: 'General' };
      const daysUntil = getDaysUntil(task.deadline);
      const priorityVal = PRIORITY_MULTIPLIER[task.priority] || 2;
      const difficulty = task.difficulty || subject.difficulty || 3;
      
      // AI Priority Score formula
      // Higher score means higher priority
      const score = (priorityVal * difficulty * 10) / daysUntil;

      return {
        task,
        subject,
        daysUntil,
        score
      };
    })
    .sort((a, b) => b.score - a.score);
};

/**
 * Generates an optimized weekly/7-day schedule based on ranked tasks and user preferences.
 * Utilizes Spaced Repetition by assigning blocks to Morning (9), Afternoon (14), Evening (19).
 */
const generateWeeklySchedule = (rankedTasks, preferences, subjects = []) => {
  const { dailyAvailableHours = 4 } = preferences;
  const scheduleSlots = [];
  const currentDate = new Date();
  
  currentDate.setHours(0, 0, 0, 0);

  const scheduledSubjectHours = {};
  
  currentDate.setHours(0, 0, 0, 0);

  const taskPool = rankedTasks.map(rt => ({
    id: rt.task._id,
    subjectId: rt.task.subject,
    title: rt.task.title,
    difficulty: rt.task.difficulty || 3,
    remainingHours: Math.max(1, rt.task.estimatedHours - (rt.task.actualHours || 0)),
    score: rt.score
  }));

  // Define spaced intervals (Morning, Afternoon, Evening)
  // Instead of consecutive hours, we assign distinct block starts.
  // We will map available hours into these chunks. 
  // E.g., if 3 hours available: 9:00, 14:00, 19:00.
  // If 4 hours available: 9:00, 10:00, 14:00, 19:00.
  const getDailyTimeSlots = (totalHours) => {
    const times = [];
    let count = 0;
    while(count < totalHours) {
      if (count % 3 === 0) times.push(9 + Math.floor(count/3)); // Morning block
      else if (count % 3 === 1) times.push(14 + Math.floor(count/3)); // Afternoon block
      else times.push(19 + Math.floor(count/3)); // Evening block
      count++;
    }
    return times.sort((a,b) => a - b);
  };

  for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
    const slotDate = new Date(currentDate);
    slotDate.setDate(currentDate.getDate() + dayOffset);

    const availableTimeSlots = getDailyTimeSlots(dailyAvailableHours);
    let lastDifficulty = 0;

    for (let slotIdx = 0; slotIdx < availableTimeSlots.length; slotIdx++) {
      let bestTaskIndex = -1;
      let highestSelectionScore = -Infinity;
      const currentHour = availableTimeSlots[slotIdx];

      for (let i = 0; i < taskPool.length; i++) {
        const item = taskPool[i];
        if (item.remainingHours <= 0) continue;

        let cognitiveLoadPenalty = 0;
        if (lastDifficulty >= 4 && item.difficulty >= 4) {
          cognitiveLoadPenalty = 15;
        }

        const selectionScore = item.score - cognitiveLoadPenalty;
        if (selectionScore > highestSelectionScore) {
          highestSelectionScore = selectionScore;
          bestTaskIndex = i;
        }
      }

      if (bestTaskIndex !== -1) {
        const target = taskPool[bestTaskIndex];
        
        scheduleSlots.push({
          task: target.id,
          subject: target.subjectId,
          date: new Date(slotDate),
          startHour: currentHour,
          duration: 1,
          completed: false
        });

        scheduledSubjectHours[target.subjectId.toString()] = (scheduledSubjectHours[target.subjectId.toString()] || 0) + 1;
        target.remainingHours -= 1;
        lastDifficulty = target.difficulty;
      } else {
        // Backfill with General Subject Study
        let bestSubject = null;
        let highestDeficit = -Infinity;
        
        subjects.forEach(sub => {
          const targetHours = sub.targetHoursPerWeek || 0;
          const currentHours = scheduledSubjectHours[sub._id.toString()] || 0;
          const deficit = targetHours - currentHours;
          
          if (deficit > highestDeficit && deficit > 0) {
            highestDeficit = deficit;
            bestSubject = sub;
          }
        });

        let subjectToSchedule = bestSubject;
        if (!subjectToSchedule && subjects.length > 0) {
          // If all targets met, fallback to hardest subject
          subjectToSchedule = [...subjects].sort((a,b) => b.difficulty - a.difficulty)[0];
        }

        if (subjectToSchedule) {
          scheduleSlots.push({
            task: undefined,
            subject: subjectToSchedule._id,
            date: new Date(slotDate),
            startHour: currentHour,
            duration: 1,
            completed: false
          });
          scheduledSubjectHours[subjectToSchedule._id.toString()] = (scheduledSubjectHours[subjectToSchedule._id.toString()] || 0) + 1;
        } else {
          break; // No subjects exist at all
        }
      }
    }
  }

  return scheduleSlots;
};

/**
 * Returns dynamic insights & recommendations based on user workload
 */
const getProductivityInsights = (tasks, subjects, completedSchedules) => {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.completed).length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  
  // Calculate workload balance
  const subjectWorkloads = {};
  subjects.forEach(sub => {
    subjectWorkloads[sub.name] = { hours: 0, color: sub.color };
  });

  tasks.forEach(task => {
    const sub = subjects.find(s => s._id.toString() === task.subject.toString());
    if (sub) {
      subjectWorkloads[sub.name].hours += task.estimatedHours;
    }
  });

  const workloadChartData = Object.keys(subjectWorkloads).map(name => ({
    name,
    hours: subjectWorkloads[name].hours,
    color: subjectWorkloads[name].color
  }));

  // AI Tip generator based on stats
  let recommendationTip = "Great start! Keep up the momentum by completing your daily scheduled study blocks.";
  if (completionRate < 30 && totalTasks > 5) {
    recommendationTip = "Workload is currently high. Consider prioritizing high-priority tasks and spacing out difficult subjects to avoid cognitive burnout.";
  } else if (completionRate > 80 && totalTasks > 0) {
    recommendationTip = "Excellent progress! You have completed most of your tasks. Feel free to add new subjects or take a well-deserved rest block.";
  } else {
    // Check if there are tasks with short deadlines
    const urgentTasks = tasks.filter(t => !t.completed && getDaysUntil(t.deadline) <= 2);
    if (urgentTasks.length > 0) {
      recommendationTip = `Focus alert: You have ${urgentTasks.length} urgent tasks due within 48 hours. Let's tackle those first!`;
    }
  }

  return {
    completionRate,
    completedTasks,
    totalTasks,
    workloadChartData,
    recommendationTip
  };
};

module.exports = {
  rankTasks,
  generateWeeklySchedule,
  getProductivityInsights
};
