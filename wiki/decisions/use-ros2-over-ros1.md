---
type: decision
created: 2026-02-09
tags: [decision, robotics, architecture, fictional-example]
status: decided
---
# Decision: Use ROS 2 over ROS 1

Adopted [[ros2]] (Humble) as the middleware for [[acme-robot-arm]] despite having a working ROS 1 prototype.

## Context

Q1 2026. We had a working ROS 1 Noetic prototype on a previous arm. ROS 1 reaches end of life in May 2025; Noetic is the last release. We were also hiring two new engineers, both ROS 2 native.

## Options considered

1. **Stay on ROS 1 Noetic** — fastest short-term, but a dead-end
2. **Migrate to ROS 2 Humble** — rewrite cost, but matches future hires + hardware vendors
3. **ros1_bridge hybrid** — keep both, bridge messages — operational complexity

## Decision

Option 2: full ROS 2 Humble. Migration done in 6 weeks by [[jane-doe]].

## Why

- Hardware vendors (Robotiq, Realsense) have first-class ROS 2 drivers
- DDS QoS gave us deterministic motion command latency
- Python 3 + composition nodes simplify our launch graphs
- New hires productive on day one

## Consequences

- 6 weeks of pure migration work, no new features
- Lost two community packages we were using (no ROS 2 port) — replaced one, rewrote the other
- ros2_control learning curve was steeper than expected (~1 week for `jane-doe`)

## Status

Decided 2026-02-09, implemented by 2026-03-20. Working in production since then. No regrets.
