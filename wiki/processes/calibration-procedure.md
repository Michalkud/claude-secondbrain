---
type: process
created: 2026-04-12
tags: [process, robotics, calibration, fictional-example]
status: active
---
# Calibration Procedure: Acme Robot Arm

Run on every power cycle, before any motion command, for [[acme-robot-arm]].

## Prerequisites

- Arm is in the **home pose** (all joints at marked zeros)
- All emergency stops cleared
- ROS 2 stack is up: `ros2 node list` shows `controller_manager`, `joint_state_broadcaster`

## Steps

### 1. Zero the joint encoders

```bash
ros2 service call /set_zero_offsets std_srvs/Empty
```

Watch `joint_states` topic — all six joints should report `position: ~0.0` (within ±0.001 rad).

### 2. Calibrate the wrist camera

Place the AR tag fixture at the marked spot on the bench. Run:

```bash
ros2 launch acme_arm calibrate_handeye.launch.py
```

This moves the arm through 12 poses, captures tag pose at each, and solves for the camera→flange transform. Result is written to `~/.acme/handeye.yaml`.

### 3. Verify reach test

```bash
ros2 launch acme_arm reach_test.launch.py
```

Arm cycles through 8 corner poses in workspace. Watch for:
- No joint errors (`/diagnostics`)
- Final-pose error < 0.5 mm reported in stdout

### 4. Log

Append to `log.md`:

```
- 2026-MM-DD HH:MM — Calibration completed. Hand-eye RMS: X.X mm. Reach test: PASS.
```

## Failure modes

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| Joint reports `nan` after zero | Encoder slipped | Power-cycle, redo step 1 |
| Hand-eye RMS > 2 mm | Camera knocked | Re-tighten mount, redo step 2 |
| Reach test final error > 1 mm | Joint backlash | Run backlash compensation tool, then retry |

## Related

- [[acme-robot-arm]] — the project this calibrates
- [[use-ros2-over-ros1]] — middleware context
