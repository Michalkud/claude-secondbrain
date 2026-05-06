---
type: concept
created: 2026-04-12
tags: [concept, robotics, math, fictional-example]
status: active
---
# Inverse Kinematics

Given a desired end-effector pose, compute joint angles that achieve it. The forward problem (joint angles → pose) is straightforward; the inverse is generally non-linear and may have zero, one, or many solutions.

## Approaches

| Method | Pros | Cons |
|--------|------|------|
| Analytical (closed-form) | Fast, exact | Only works for specific kinematic structures (e.g. spherical wrist) |
| Numerical (Jacobian-based) | Works for any chain | Local minima, no convergence guarantees |
| Optimization-based (e.g. TRAC-IK) | Handles redundancy and joint limits | Slower; needs good seed |

## In this vault

The [[acme-robot-arm]] uses TRAC-IK because its 6-DOF kinematics has no clean analytical form (offset wrist) and the optimization handles joint-limit avoidance natively.

## References

- Diankov, R. (2010). *Automated construction of robotic manipulation programs*. (Source for IKFast.)
- Beeson, P., & Ames, B. (2015). *TRAC-IK: An open-source library for improved solving of generic inverse kinematics*. Humanoids 2015.
