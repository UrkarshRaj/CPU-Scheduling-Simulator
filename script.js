/**
 * CPU Scheduling Simulator
 * -----------------------
 * Implements four classic CPU scheduling algorithms in vanilla JavaScript:
 * 1. First Come First Serve (FCFS) - Non-preemptive
 * 2. Shortest Job First (SJF) - Non-preemptive
 * 3. Priority Scheduling - Non-preemptive (Lower number = Higher priority)
 * 4. Round Robin (RR) - Preemptive with Time Quantum
 */

"use strict";

/* ==========================================================================
   1. Constants, Sample Dataset, and Algorithm Explanations
   ========================================================================== */

/**
 * Sample dataset chosen to demonstrate:
 * - Different arrival times (0, 2, 4, 5, 16)
 * - Different execution orders across FCFS, SJF, Priority, and Round Robin
 * - A CPU idle period (from t = 13 to t = 16 before P5 arrives)
 */
const SAMPLE_PROCESSES = [
  { id: "P1", arrivalTime: 0, burstTime: 5, priority: 2 },
  { id: "P2", arrivalTime: 2, burstTime: 3, priority: 1 },
  { id: "P3", arrivalTime: 4, burstTime: 1, priority: 3 },
  { id: "P4", arrivalTime: 5, burstTime: 4, priority: 2 },
  { id: "P5", arrivalTime: 16, burstTime: 2, priority: 1 }
];

/**
 * Distinct, high-contrast color palette for process blocks & badges.
 */
const PROCESS_COLORS = [
  "#4f46e5", // Indigo
  "#0284c7", // Sky
  "#059669", // Emerald
  "#d97706", // Amber
  "#db2777", // Pink
  "#7c3aed", // Violet
  "#0d9488", // Teal
  "#e11d48", // Rose
  "#2563eb", // Blue
  "#65a30d"  // Lime
];

/**
 * Beginner-friendly explanations displayed dynamically for each algorithm.
 */
const ALGORITHM_INFO = {
  FCFS: {
    title: "First Come First Serve (FCFS)",
    tag: "Non-preemptive",
    summary:
      "Processes are executed strictly in the order they arrive in the ready queue. Once a process starts running, it keeps the CPU until it finishes.",
    how:
      "Sort processes by Arrival Time. If the CPU finishes early and the next process hasn't arrived yet, the CPU stays IDLE until that process arrives.",
    tieBreaker:
      "If two processes arrive at the exact same time, the one listed earlier in the table runs first."
  },
  SJF: {
    title: "Shortest Job First (Non-preemptive SJF)",
    tag: "Non-preemptive",
    summary:
      "Among all processes that have already arrived, the CPU picks the one with the smallest Burst Time. This minimizes average waiting time for a given set of jobs.",
    how:
      "At each scheduling decision, inspect all arrived and unfinished processes and run the shortest burst completely. If none have arrived yet, wait in IDLE state.",
    tieBreaker:
      "Equal burst times break by earlier Arrival Time, and then by original table order."
  },
  PRIORITY: {
    title: "Priority Scheduling (Non-preemptive)",
    tag: "Non-preemptive",
    summary:
      "Each process is assigned a priority number. Among arrived processes, the CPU always selects the one with the highest priority and runs it to completion.",
    how:
      "Convention: Lower priority number means higher priority (e.g., Priority 1 runs before Priority 3). If no process is ready, CPU remains IDLE until the next arrival.",
    tieBreaker:
      "Equal priorities break by earlier Arrival Time, and then by original table order."
  },
  RR: {
    title: "Round Robin (RR)",
    tag: "Preemptive",
    summary:
      "Designed for time-sharing systems, Round Robin gives every ready process a fixed CPU slice called a Time Quantum in circular FIFO order.",
    how:
      "A process runs for at most one Time Quantum. If it doesn't finish, it is paused and placed at the back of the ready queue after any newly arrived processes at that timestamp.",
    tieBreaker:
      "Simultaneous arrivals enter the ready queue in original table order. New arrivals at time t are enqueued before a process preempted at time t."
  }
};

/* ==========================================================================
   2. Application State
   ========================================================================== */

let processes = [];
let processColorMap = new Map();

/* ==========================================================================
   3. Helper Functions
   ========================================================================== */

/**
 * Assigns a consistent color from PROCESS_COLORS to each Process ID.
 */
function getProcessColor(pid) {
  if (!processColorMap.has(pid)) {
    const color = PROCESS_COLORS[processColorMap.size % PROCESS_COLORS.length];
    processColorMap.set(pid, color);
  }
  return processColorMap.get(pid);
}

/**
 * Normalizes processes by preserving their input order index (`order`).
 * This guarantees deterministic tie-breaking across all algorithms.
 */
function prepareProcesses(inputList) {
  return inputList.map((proc, index) => ({
    id: proc.id,
    arrivalTime: proc.arrivalTime,
    burstTime: proc.burstTime,
    priority: proc.priority,
    order: index
  }));
}

/**
 * Appends a segment to the Gantt timeline, merging adjacent IDLE blocks
 * if needed so the chart stays clean.
 */
function pushTimelineSegment(timeline, pid, start, end, isIdle = false) {
  if (end <= start) return;

  const last = timeline[timeline.length - 1];
  if (last && last.isIdle && isIdle && last.end === start) {
    last.end = end;
    return;
  }

  timeline.push({ pid, start, end, isIdle });
}

/**
 * Computes Completion, Turnaround, Waiting, Response times, and overall
 * summary metrics from the completed process list and Gantt timeline.
 */
function buildSimulationSummary(completedProcesses, timeline) {
  // Sort results back to original input table order for clean comparison
  const orderedResults = [...completedProcesses].sort((a, b) => a.order - b.order);

  let totalWaiting = 0;
  let totalTurnaround = 0;
  let totalResponse = 0;
  let totalBurst = 0;

  orderedResults.forEach((proc) => {
    proc.turnaroundTime = proc.completionTime - proc.arrivalTime;
    proc.waitingTime = proc.turnaroundTime - proc.burstTime;
    proc.responseTime = proc.firstStartTime - proc.arrivalTime;

    totalWaiting += proc.waitingTime;
    totalTurnaround += proc.turnaroundTime;
    totalResponse += proc.responseTime;
    totalBurst += proc.burstTime;
  });

  const count = orderedResults.length;
  const totalTime = timeline.length > 0 ? timeline[timeline.length - 1].end : 0;
  const startTime = timeline.length > 0 ? timeline[0].start : 0;
  const elapsedSpan = totalTime - startTime;
  const cpuUtilization = elapsedSpan > 0 ? (totalBurst / elapsedSpan) * 100 : 0;

  return {
    timeline,
    results: orderedResults,
    averages: {
      waitingTime: totalWaiting / count,
      turnaroundTime: totalTurnaround / count,
      responseTime: totalResponse / count,
      cpuUtilization
    },
    totalTime
  };
}

/* ==========================================================================
   4. CPU Scheduling Algorithms
   ========================================================================== */

/**
 * 1. First Come First Serve (FCFS) - Non-preemptive
 * Tie-breaker: Arrival Time ascending, then original table order.
 */
function simulateFCFS(inputList) {
  const queue = prepareProcesses(inputList).sort((a, b) => {
    if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
    return a.order - b.order;
  });

  const timeline = [];
  let currentTime = 0;

  queue.forEach((proc) => {
    // If CPU is free before the next process arrives, record IDLE time
    if (currentTime < proc.arrivalTime) {
      pushTimelineSegment(timeline, "IDLE", currentTime, proc.arrivalTime, true);
      currentTime = proc.arrivalTime;
    }

    proc.firstStartTime = currentTime;
    const endTime = currentTime + proc.burstTime;
    pushTimelineSegment(timeline, proc.id, currentTime, endTime, false);

    proc.completionTime = endTime;
    currentTime = endTime;
  });

  return buildSimulationSummary(queue, timeline);
}

/**
 * 2. Shortest Job First (SJF) - Non-preemptive
 * Picks the arrived process with the smallest Burst Time.
 * Tie-breaker: Burst Time -> Arrival Time -> original table order.
 */
function simulateSJF(inputList) {
  const list = prepareProcesses(inputList);
  const completed = [];
  const timeline = [];
  const isDone = new Array(list.length).fill(false);

  let currentTime = 0;

  while (completed.length < list.length) {
    // Find all processes that have arrived by currentTime and are not yet done
    const ready = [];
    for (let i = 0; i < list.length; i++) {
      if (!isDone[i] && list[i].arrivalTime <= currentTime) {
        ready.push({ proc: list[i], index: i });
      }
    }

    if (ready.length === 0) {
      // No process is ready yet: jump to the earliest remaining arrival time
      let nextArrival = Infinity;
      for (let i = 0; i < list.length; i++) {
        if (!isDone[i] && list[i].arrivalTime < nextArrival) {
          nextArrival = list[i].arrivalTime;
        }
      }
      pushTimelineSegment(timeline, "IDLE", currentTime, nextArrival, true);
      currentTime = nextArrival;
      continue;
    }

    // Choose shortest burst time; break ties by arrival time, then input order
    ready.sort((a, b) => {
      if (a.proc.burstTime !== b.proc.burstTime) {
        return a.proc.burstTime - b.proc.burstTime;
      }
      if (a.proc.arrivalTime !== b.proc.arrivalTime) {
        return a.proc.arrivalTime - b.proc.arrivalTime;
      }
      return a.proc.order - b.proc.order;
    });

    const chosen = ready[0];
    const proc = chosen.proc;

    proc.firstStartTime = currentTime;
    const endTime = currentTime + proc.burstTime;
    pushTimelineSegment(timeline, proc.id, currentTime, endTime, false);

    proc.completionTime = endTime;
    currentTime = endTime;
    isDone[chosen.index] = true;
    completed.push(proc);
  }

  return buildSimulationSummary(completed, timeline);
}

/**
 * 3. Priority Scheduling - Non-preemptive
 * Convention: Lower priority number = Higher priority.
 * Tie-breaker: Priority -> Arrival Time -> original table order.
 */
function simulatePriority(inputList) {
  const list = prepareProcesses(inputList);
  const completed = [];
  const timeline = [];
  const isDone = new Array(list.length).fill(false);

  let currentTime = 0;

  while (completed.length < list.length) {
    const ready = [];
    for (let i = 0; i < list.length; i++) {
      if (!isDone[i] && list[i].arrivalTime <= currentTime) {
        ready.push({ proc: list[i], index: i });
      }
    }

    if (ready.length === 0) {
      let nextArrival = Infinity;
      for (let i = 0; i < list.length; i++) {
        if (!isDone[i] && list[i].arrivalTime < nextArrival) {
          nextArrival = list[i].arrivalTime;
        }
      }
      pushTimelineSegment(timeline, "IDLE", currentTime, nextArrival, true);
      currentTime = nextArrival;
      continue;
    }

    // Pick lowest priority number; break ties by arrival time, then input order
    ready.sort((a, b) => {
      if (a.proc.priority !== b.proc.priority) {
        return a.proc.priority - b.proc.priority;
      }
      if (a.proc.arrivalTime !== b.proc.arrivalTime) {
        return a.proc.arrivalTime - b.proc.arrivalTime;
      }
      return a.proc.order - b.proc.order;
    });

    const chosen = ready[0];
    const proc = chosen.proc;

    proc.firstStartTime = currentTime;
    const endTime = currentTime + proc.burstTime;
    pushTimelineSegment(timeline, proc.id, currentTime, endTime, false);

    proc.completionTime = endTime;
    currentTime = endTime;
    isDone[chosen.index] = true;
    completed.push(proc);
  }

  return buildSimulationSummary(completed, timeline);
}

/**
 * 4. Round Robin (RR) - Preemptive
 * Uses a FIFO ready queue with fixed Time Quantum.
 * New arrivals up to `currentTime` are enqueued before a preempted process
 * is placed back at the end of the queue.
 */
function simulateRoundRobin(inputList, quantum) {
  const sortedByArrival = prepareProcesses(inputList)
    .map((proc) => ({
      ...proc,
      remainingTime: proc.burstTime,
      firstStartTime: null
    }))
    .sort((a, b) => {
      if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
      return a.order - b.order;
    });

  const timeline = [];
  const readyQueue = [];
  const completed = [];

  let nextArrivalIdx = 0;
  let currentTime = 0;

  // Helper to push all processes that have arrived by `time` into readyQueue
  function enqueueArrivals(time) {
    while (
      nextArrivalIdx < sortedByArrival.length &&
      sortedByArrival[nextArrivalIdx].arrivalTime <= time
    ) {
      readyQueue.push(sortedByArrival[nextArrivalIdx]);
      nextArrivalIdx++;
    }
  }

  // Enqueue processes arriving at time 0 (if any)
  enqueueArrivals(currentTime);

  while (completed.length < sortedByArrival.length) {
    if (readyQueue.length === 0) {
      // CPU must stay IDLE until the next process arrives
      const nextArrivalTime = sortedByArrival[nextArrivalIdx].arrivalTime;
      pushTimelineSegment(timeline, "IDLE", currentTime, nextArrivalTime, true);
      currentTime = nextArrivalTime;
      enqueueArrivals(currentTime);
      continue;
    }

    const currentProc = readyQueue.shift();

    // Record the very first time this process receives the CPU (for Response Time)
    if (currentProc.firstStartTime === null) {
      currentProc.firstStartTime = currentTime;
    }

    const runDuration = Math.min(quantum, currentProc.remainingTime);
    const endTime = currentTime + runDuration;

    pushTimelineSegment(timeline, currentProc.id, currentTime, endTime, false);

    currentProc.remainingTime -= runDuration;
    currentTime = endTime;

    // Enqueue any processes that arrived during [start, endTime] BEFORE re-queueing currentProc
    enqueueArrivals(currentTime);

    if (currentProc.remainingTime > 0) {
      readyQueue.push(currentProc);
    } else {
      currentProc.completionTime = currentTime;
      completed.push(currentProc);
    }
  }

  return buildSimulationSummary(completed, timeline);
}

/* ==========================================================================
   5. DOM Elements & UI Rendering
   ========================================================================== */

let dom = {};

function cacheDomElements() {
  dom = {
    algorithmSelect: document.getElementById("algorithmSelect"),
    quantumGroup: document.getElementById("quantumGroup"),
    timeQuantumInput: document.getElementById("timeQuantumInput"),
    runSimulationBtn: document.getElementById("runSimulationBtn"),
    loadSampleBtn: document.getElementById("loadSampleBtn"),
    resetBtn: document.getElementById("resetBtn"),
    clearAllBtn: document.getElementById("clearAllBtn"),
    simulationError: document.getElementById("simulationError"),

    processForm: document.getElementById("processForm"),
    processIdInput: document.getElementById("processIdInput"),
    arrivalTimeInput: document.getElementById("arrivalTimeInput"),
    burstTimeInput: document.getElementById("burstTimeInput"),
    priorityInput: document.getElementById("priorityInput"),
    formError: document.getElementById("formError"),

    processCount: document.getElementById("processCount"),
    processTableBody: document.getElementById("processTableBody"),
    emptyProcessMsg: document.getElementById("emptyProcessMsg"),

    explanationTitle: document.getElementById("explanationTitle"),
    explanationTag: document.getElementById("explanationTag"),
    explanationSummary: document.getElementById("explanationSummary"),
    explanationHow: document.getElementById("explanationHow"),
    explanationTie: document.getElementById("explanationTie"),

    ganttEmptyState: document.getElementById("ganttEmptyState"),
    ganttContainer: document.getElementById("ganttContainer"),
    ganttTrack: document.getElementById("ganttTrack"),
    executionOrderText: document.getElementById("executionOrderText"),

    avgWaitingValue: document.getElementById("avgWaitingValue"),
    avgTurnaroundValue: document.getElementById("avgTurnaroundValue"),
    avgResponseValue: document.getElementById("avgResponseValue"),
    cpuUtilValue: document.getElementById("cpuUtilValue"),

    totalTimeBadge: document.getElementById("totalTimeBadge"),
    resultsEmptyState: document.getElementById("resultsEmptyState"),
    resultsTableWrapper: document.getElementById("resultsTableWrapper"),
    resultsTableBody: document.getElementById("resultsTableBody")
  };
}

function showError(element, message) {
  element.textContent = message;
  element.hidden = false;
}

function clearError(element) {
  element.textContent = "";
  element.hidden = true;
}

/**
 * Generates the next suggested Process ID (e.g., P6) to make data entry faster.
 */
function suggestNextProcessId() {
  let num = processes.length + 1;
  const existing = new Set(processes.map((p) => p.id.toUpperCase()));
  while (existing.has(`P${num}`)) {
    num++;
  }
  dom.processIdInput.value = `P${num}`;
}

/**
 * Updates the algorithm explanation panel and toggles the Time Quantum input.
 */
function renderAlgorithmPanel() {
  const algo = dom.algorithmSelect.value;
  const info = ALGORITHM_INFO[algo];

  dom.explanationTitle.textContent = info.title;
  dom.explanationTag.textContent = info.tag;
  dom.explanationSummary.textContent = info.summary;
  dom.explanationHow.textContent = info.how;
  dom.explanationTie.textContent = info.tieBreaker;

  const isRoundRobin = algo === "RR";
  dom.quantumGroup.classList.toggle("is-hidden", !isRoundRobin);
  dom.timeQuantumInput.disabled = !isRoundRobin;
}

/**
 * Renders the input Process Queue table.
 */
function renderProcessTable() {
  dom.processTableBody.innerHTML = "";
  dom.processCount.textContent = String(processes.length);

  if (processes.length === 0) {
    dom.emptyProcessMsg.hidden = false;
    return;
  }

  dom.emptyProcessMsg.hidden = true;

  processes.forEach((proc, index) => {
    const color = getProcessColor(proc.id);
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>
        <span class="pid-badge" style="background-color: ${color};">${escapeHtml(proc.id)}</span>
      </td>
      <td>${proc.arrivalTime}</td>
      <td>${proc.burstTime}</td>
      <td>${proc.priority}</td>
      <td>
        <button type="button" class="btn-remove" data-index="${index}" aria-label="Remove ${escapeHtml(proc.id)}">
          Remove
        </button>
      </td>
    `;

    dom.processTableBody.appendChild(tr);
  });
}

/**
 * Escapes HTML special characters to safely render user-provided Process IDs.
 */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Clears the Gantt chart, metric summary cards, and results table.
 */
function clearSimulationOutput() {
  dom.ganttEmptyState.hidden = false;
  dom.ganttContainer.hidden = true;
  dom.ganttTrack.innerHTML = "";
  dom.executionOrderText.textContent = "";

  dom.avgWaitingValue.textContent = "--";
  dom.avgTurnaroundValue.textContent = "--";
  dom.avgResponseValue.textContent = "--";
  dom.cpuUtilValue.textContent = "--";

  dom.totalTimeBadge.textContent = "";
  dom.resultsEmptyState.hidden = false;
  dom.resultsTableWrapper.hidden = true;
  dom.resultsTableBody.innerHTML = "";
}

/**
 * Renders the Gantt chart, average metrics, and per-process metrics table.
 */
function renderSimulationOutput(summary) {
  // 1. Gantt Chart
  dom.ganttEmptyState.hidden = true;
  dom.ganttContainer.hidden = false;
  dom.ganttTrack.innerHTML = "";

  const totalSpan = summary.timeline.reduce(
    (acc, seg) => acc + (seg.end - seg.start),
    0
  );

  summary.timeline.forEach((seg, idx) => {
    const duration = seg.end - seg.start;
    const block = document.createElement("div");
    block.className = seg.isIdle ? "gantt-block is-idle" : "gantt-block";

    // Proportional flex-grow based on duration so longer jobs look wider
    block.style.flex = `${duration} 0 ${Math.max(58, Math.round((duration / Math.max(totalSpan, 1)) * 420))}px`;

    if (!seg.isIdle) {
      block.style.backgroundColor = getProcessColor(seg.pid);
    }

    block.title = `${seg.pid}: ${seg.start} to ${seg.end} (Duration: ${duration})`;

    // Show start timestamp on the first block, and end timestamp on every block
    const startLabel =
      idx === 0 ? `<span class="gantt-time-start">${seg.start}</span>` : "";

    block.innerHTML = `
      <span class="gantt-pid">${escapeHtml(seg.pid)}</span>
      <span class="gantt-duration">${duration}u</span>
      ${startLabel}
      <span class="gantt-time-end">${seg.end}</span>
    `;

    dom.ganttTrack.appendChild(block);
  });

  // Execution order summary text
  dom.executionOrderText.textContent = summary.timeline
    .map((seg) => `${seg.pid} (${seg.start}-${seg.end})`)
    .join("  \u2192  ");

  // 2. Average Metrics
  dom.avgWaitingValue.textContent = summary.averages.waitingTime.toFixed(2);
  dom.avgTurnaroundValue.textContent = summary.averages.turnaroundTime.toFixed(2);
  dom.avgResponseValue.textContent = summary.averages.responseTime.toFixed(2);
  dom.cpuUtilValue.textContent = `${summary.averages.cpuUtilization.toFixed(1)}%`;

  // 3. Detailed Results Table
  dom.totalTimeBadge.textContent = `Total Time: ${summary.totalTime}`;
  dom.resultsEmptyState.hidden = true;
  dom.resultsTableWrapper.hidden = false;
  dom.resultsTableBody.innerHTML = "";

  summary.results.forEach((proc) => {
    const color = getProcessColor(proc.id);
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>
        <span class="pid-badge" style="background-color: ${color};">${escapeHtml(proc.id)}</span>
      </td>
      <td>${proc.arrivalTime}</td>
      <td>${proc.burstTime}</td>
      <td>${proc.priority}</td>
      <td><strong>${proc.completionTime}</strong></td>
      <td>${proc.turnaroundTime}</td>
      <td>${proc.waitingTime}</td>
      <td>${proc.responseTime}</td>
    `;

    dom.resultsTableBody.appendChild(tr);
  });
}

/* ==========================================================================
   6. Input Validation & Event Handlers
   ========================================================================== */

/**
 * Parses and validates an integer field.
 */
function parseStrictInteger(rawValue) {
  if (rawValue === "" || rawValue === null || rawValue === undefined) {
    return NaN;
  }
  const num = Number(rawValue);
  return Number.isInteger(num) ? num : NaN;
}

/**
 * Handles adding a new process from the form.
 */
function handleAddProcess(event) {
  event.preventDefault();
  clearError(dom.formError);
  clearError(dom.simulationError);

  const pid = dom.processIdInput.value.trim();
  const arrivalTime = parseStrictInteger(dom.arrivalTimeInput.value);
  const burstTime = parseStrictInteger(dom.burstTimeInput.value);
  const priority = parseStrictInteger(dom.priorityInput.value);

  // Validate Process ID
  if (!pid) {
    showError(dom.formError, "Please enter a Process ID (e.g., P1).");
    return;
  }
  if (!/^[A-Za-z0-9_-]{1,10}$/.test(pid)) {
    showError(
      dom.formError,
      "Process ID must be 1-10 characters (letters, numbers, _ or -)."
    );
    return;
  }
  const duplicate = processes.some(
    (p) => p.id.toLowerCase() === pid.toLowerCase()
  );
  if (duplicate) {
    showError(dom.formError, `Process ID "${pid}" already exists.`);
    return;
  }

  // Validate numeric fields
  if (Number.isNaN(arrivalTime) || arrivalTime < 0) {
    showError(
      dom.formError,
      "Arrival Time must be a whole number greater than or equal to 0."
    );
    return;
  }
  if (Number.isNaN(burstTime) || burstTime < 1) {
    showError(
      dom.formError,
      "Burst Time must be a whole number greater than or equal to 1."
    );
    return;
  }
  if (Number.isNaN(priority) || priority < 0) {
    showError(
      dom.formError,
      "Priority must be a whole number greater than or equal to 0."
    );
    return;
  }

  processes.push({ id: pid, arrivalTime, burstTime, priority });
  getProcessColor(pid);
  renderProcessTable();
  clearSimulationOutput();
  suggestNextProcessId();
}

/**
 * Runs the currently selected scheduling algorithm and renders results.
 */
function handleRunSimulation() {
  clearError(dom.simulationError);

  if (processes.length === 0) {
    showError(
      dom.simulationError,
      "Please add at least one process (or click Load Sample Data) before running."
    );
    return;
  }

  const algo = dom.algorithmSelect.value;
  let summary;

  if (algo === "FCFS") {
    summary = simulateFCFS(processes);
  } else if (algo === "SJF") {
    summary = simulateSJF(processes);
  } else if (algo === "PRIORITY") {
    summary = simulatePriority(processes);
  } else if (algo === "RR") {
    const quantum = parseStrictInteger(dom.timeQuantumInput.value);
    if (Number.isNaN(quantum) || quantum < 1) {
      showError(
        dom.simulationError,
        "Time Quantum for Round Robin must be a whole number >= 1."
      );
      return;
    }
    summary = simulateRoundRobin(processes, quantum);
  }

  renderSimulationOutput(summary);
}

/**
 * Loads the built-in sample dataset into the process table.
 */
function loadSampleDataset() {
  clearError(dom.formError);
  clearError(dom.simulationError);
  processColorMap.clear();

  processes = SAMPLE_PROCESSES.map((proc) => {
    getProcessColor(proc.id);
    return { ...proc };
  });

  renderProcessTable();
  suggestNextProcessId();
}

/**
 * Resets the simulator back to the default sample dataset and clears old output.
 */
function handleReset() {
  dom.algorithmSelect.value = "FCFS";
  dom.timeQuantumInput.value = "2";
  dom.arrivalTimeInput.value = "0";
  dom.burstTimeInput.value = "4";
  dom.priorityInput.value = "1";

  loadSampleDataset();
  renderAlgorithmPanel();
  clearSimulationOutput();
}

/**
 * Removes all processes from the queue.
 */
function handleClearAll() {
  clearError(dom.formError);
  clearError(dom.simulationError);
  processes = [];
  processColorMap.clear();
  renderProcessTable();
  clearSimulationOutput();
  suggestNextProcessId();
}

/* ==========================================================================
   7. Event Listeners & Initialization
   ========================================================================== */

function bindEvents() {
  dom.algorithmSelect.addEventListener("change", () => {
    clearError(dom.simulationError);
    renderAlgorithmPanel();
  });

  dom.processForm.addEventListener("submit", handleAddProcess);
  dom.runSimulationBtn.addEventListener("click", handleRunSimulation);

  dom.loadSampleBtn.addEventListener("click", () => {
    loadSampleDataset();
    clearSimulationOutput();
  });

  dom.resetBtn.addEventListener("click", handleReset);
  dom.clearAllBtn.addEventListener("click", handleClearAll);

  // Event delegation for removing individual processes
  dom.processTableBody.addEventListener("click", (event) => {
    const removeBtn = event.target.closest(".btn-remove");
    if (!removeBtn) return;

    const index = Number(removeBtn.dataset.index);
    if (!Number.isNaN(index)) {
      processes.splice(index, 1);
      renderProcessTable();
      clearSimulationOutput();
      suggestNextProcessId();
    }
  });
}

// Initialize the application when the page loads
function initApp() {
  cacheDomElements();
  bindEvents();
  loadSampleDataset();
  renderAlgorithmPanel();
  handleRunSimulation();
}

// Run initialization in browser environments
if (typeof document !== "undefined") {
  initApp();
}

// Export pure scheduling functions for automated Node.js verification
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    SAMPLE_PROCESSES,
    simulateFCFS,
    simulateSJF,
    simulatePriority,
    simulateRoundRobin
  };
}
