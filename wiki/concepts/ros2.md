---
type: concept
created: 2026-04-12
tags: [concept, robotics, middleware, fictional-example]
status: active
---
# ROS 2

The Robot Operating System, second generation. A middleware + tooling ecosystem for building robot software.

## Why it exists

ROS 1 (released 2007) had a single master node, no real-time guarantees, and Python 2 in its bones. ROS 2 rebuilt the foundations on top of DDS (Data Distribution Service) for distributed, real-time-friendly messaging.

## Key concepts

- **Nodes**: independent processes that publish/subscribe to topics
- **Topics**: typed message channels (DDS-backed)
- **Services**: request/response RPCs
- **Actions**: long-running tasks with progress feedback
- **QoS profiles**: per-topic delivery guarantees (reliability, durability, deadline)

## In this vault

[[acme-robot-arm]] runs on ROS 2 Humble. See [[use-ros2-over-ros1]] for why we chose 2 despite legacy code in 1.

## Common companions

- **MoveIt 2** — motion planning framework, depends on [[inverse-kinematics]] solvers
- **Nav2** — autonomous navigation stack
- **rclcpp / rclpy** — C++ and Python client libraries
