# CPU Scheduling Simulator

A beginner-friendly Operating Systems college project built with **HTML**, **CSS**, and **vanilla JavaScript**. It visualizes how classic CPU scheduling algorithms execute processes, handles CPU idle periods, generates a color-coded Gantt chart, and computes all standard scheduling metrics.

## Features

- **Four CPU Scheduling Algorithms**:
  - **First Come First Serve (FCFS)** — Non-preemptive
  - **Shortest Job First (SJF)** — Non-preemptive
  - **Priority Scheduling** — Non-preemptive
  - **Round Robin (RR)** — Preemptive with configurable Time Quantum
- **Process Management**: Add and remove processes with Process ID, Arrival Time, Burst Time, and Priority.
- **Interactive Gantt Chart**: Color-coded process blocks showing execution order, duration, start/end timestamps, and hatched **CPU IDLE** periods.
- **Calculated Metrics**:
  - Completion Time (`CT`)
  - Turnaround Time (`TAT = CT - AT`)
  - Waiting Time (`WT = TAT - BT`)
  - Response Time (`RT = First Start Time - AT`)
  - Average Waiting Time, Average Turnaround Time, Average Response Time, and CPU Utilization (`%`)
- **Sample Dataset & Controls**: Pre-loaded sample dataset, **Run Simulation**, **Load Sample Data**, **Clear All**, and **Reset** buttons.
- **Input Validation**: Checks unique Process IDs, non-negative Arrival Times and Priorities, positive Burst Times, and positive Round Robin Time Quantum.
- **Offline Ready**: Runs directly in any modern browser by opening `index.html` with zero external frameworks or libraries.

## Priority Convention & Tie-Breaking Rules

- **Priority Convention**: **Lower number = Higher priority** (e.g., Priority `1` has higher priority than Priority `3`; `0` is allowed as the highest possible priority).
- **Tie-Breaking Rules**:
  - **FCFS**: Earlier Arrival Time first; ties break by original table order.
  - **SJF (Non-preemptive)**: Smallest Burst Time among arrived processes; ties break by earlier Arrival Time, then original table order.
  - **Priority (Non-preemptive)**: Lowest Priority number among arrived processes; ties break by earlier Arrival Time, then original table order.
  - **Round Robin**: Processes enter a FIFO ready queue by Arrival Time (ties broken by original table order). When a process finishes its Time Quantum without completing, any new processes that arrived up to that timestamp are enqueued **before** the preempted process is placed back at the end of the queue.

## Project Structure

```text
OS-Project/
├── index.html   # Page structure, controls, Gantt chart, and metrics tables
├── style.css    # Responsive layout and visual styling
├── script.js    # Scheduling algorithms, input validation, and DOM rendering
└── README.md    # Documentation, conventions, and usage instructions
```

## How to Run

1. Open the `OS-Project` folder.
2. Double-click `index.html` (or right-click -> **Open with** your preferred web browser such as Chrome, Edge, or Firefox).
3. Select an algorithm, adjust the processes or Time Quantum (for Round Robin), and click **Run Simulation**.
