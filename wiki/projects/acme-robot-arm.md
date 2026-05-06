---
type: project
created: 2026-04-12
tags: [robotics, ros2, project, fictional-example]
status: active
---
# Acme Robot Arm

A 6-DOF collaborative robot arm built by [[acme-robotics]] for light assembly tasks. This page is a **fictional example** demonstrating how a real project page looks in this vault.

## Goal

Reach 0.1 mm repeatability with sub-100 ms cycle time, using only off-the-shelf brushless motors and a single SBC for control.

## Stack

- **Compute**: NVIDIA Jetson Orin Nano running ROS 2 Humble — see [[ros2]]
- **Motion**: 6× custom brushless modules with on-board FOC drivers
- **Vision**: Intel RealSense D435i for end-effector pose feedback
- **Solver**: TRAC-IK for [[inverse-kinematics]], MoveIt 2 for planning

## Architecture

```
Joystick / Programmer
        ↓
  ROS 2 navigation node
        ↓
  MoveIt 2 (planning)
        ↓
  TRAC-IK (IK solve)
        ↓
  ros2_control (joint trajectory)
        ↓
  CAN bus → 6× motor drivers
```

## Decisions

- [[use-ros2-over-ros1]] — chose ROS 2 over ROS 1 in Q1 2026 despite legacy code

## Procedures

- [[calibration-procedure]] — initial joint zeroing, run on every power cycle

## People

- [[jane-doe]] — lead robotics engineer, owns the controls stack

## Status

In integration testing. Three of six joints are tuned; vision loop is closed in the lab cell. Target: customer demo by 2026-06-15.
