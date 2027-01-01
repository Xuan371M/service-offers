# Raw client extract — SAMPLE ONLY

> **Sample deliverable.** This file is a fictional raw manuscript extract created to demonstrate the conversion step of the LaTeX typesetting service. The paper, authors, numbers and references are invented for the sample and do not describe real research or real publications.

## Title

Adaptive Headway Spacing for Urban Rail Platforms - a fluid queue approximation

## Authors

Avery L. Sample and Jordan K. Example, Northbridge Institute of Technology

## Abstract (client draft)

Urban rail platforms suffer from uneven waiting times when demand changes faster than the timetable. We propose a simple adaptive headway spacing rule based on a fluid queue approximation and show in a synthetic testbed that it keeps mean passenger wait close to a target value across three demand levels. (client note: tighten this and add the numbers from Table 2)

## 1 Introduction (client draft, needs cleanup)

Headway regularization is a long-standing topic in transit operations (Alvarez & Chen, 2019; also cited as alvarez-chen 19 in my notes). Waiting time on platforms is the part of the trip passengers notice most (Dahl 2020; dahl, "Passenger waiting time...", Urban Mobility Review). Crowding and capacity constraints interact with headways in ways that a fixed timetable cannot absorb (Grant and Silva 2022). Earlier fluid approximations for batch service (Chen & Okafor 2021) give closed-form wait expressions that are easy to explain to planners. See also Lopez and Rahman 2025 for a practical summary of fluid queue bounds. Passenger arrival regularity matters too (Kowalski & Nguyen 2020).

Our contribution is threefold: (i) a one-parameter feedback rule for headway spacing, (ii) a local stability condition, (iii) a numerical comparison on a synthetic three-scenario testbed.

## 2 Model (client draft with inconsistent notation)

Let lambda be passenger arrivals per minute, C the train capacity in passengers, and h the headway in minutes. The capacity rate is mu = C/h. Utilization rho = lambda / mu = lambda*h/C. For rho < 1 the mean wait approximation is

W = h / (2 * (1 - lambda*h/C))      [client note: in the old draft I wrote W = h / (2(1 - rho)) and sometimes used Λ instead of lambda]

Derivative: dW/dh = 1 / (2*(1 - a h)^2) where a = lambda/C.

Adaptive update: h_{n+1} = clip(h_n - kappa*(W_n - W_target), h_min, h_max).

Stability (need to show the derivation in an appendix): 0 < kappa < 4*(1 - lambda*h*/C)^2.

## 3 Experiments (client draft table, messy)

demand, fixed4_W, fixed5_W, fixed6_W, adaptive_h, adaptive_W
40, 2.94, 4.17, 5.77, 5.556, 5.00
60, 3.85, 6.25, 10.71, 4.545, 5.00
80, 5.56, 12.50, 75.00, 3.846, 5.00

Convergence at lambda=80 starting from h0=5, kappa=0.35, W_target=5:
n=0 h=5.000 W=12.500 next=3.000
n=1 h=3.000 W=2.885 next=3.740
n=2 h=3.740 W=4.658 next=3.860
n=3 h=3.860 W=5.048 next=3.843
n=4 h=3.843 W=4.991 next=3.847
n=5 h=3.847 W=5.002 next=3.846
n=6 h=3.846 W=5.000 next=3.846

Objective test: J = alpha*W + beta/h with alpha=1, beta=10, h_min=3. At lambda=40 optimum h=3.294, W=2.236, J=5.272. At lambda=60 the unconstrained optimum is 2.91, so it hits the bound h=3.0, W=2.344, J=5.677. At lambda=80 it also hits h=3.0, W=2.885, J=6.218.

## References (client pasted these in mixed styles; some duplicates)

1. Alvarez, M. and Chen, R. Headway regularization in high-frequency rail: a review of holding strategies. Journal of Transit Modelling 14(2), 101-124, 2019.
2. Alvarez & Chen (2019) - same paper as above, cited again as alvarez-chen 19.
3. Chen, R., Okafor, D. Fluid approximations for platform queues with batch service. Transportation Queueing Letters 9(1), 33-58, 2021.
4. Dahl, S. Passenger waiting time and perceived service quality on urban rail platforms. Urban Mobility Review 6(4), 210-229, 2020.
5. Fernandez, L. and Ito, K. Feedback control of transit headways under uncertain demand. Control in Transportation Systems 51(9), 77-92, 2018.
6. Grant, P. and Silva, A. Capacity constraints and crowding in metro systems. Journal of Public Transport Research 25(3), 145-168, 2022.
7. Hassan, N. Adaptive timetabling with rolling-horizon updates. Operations Research in Mobility 18, 100-127, 2023.
8. Ito, K. and Weber, T. Stability conditions for discrete-time headway controllers. Transit Control Letters 12(2), 55-71, 2017.
9. Jensen, E. and Patel, R. Data requirements for real-time headway management. Journal of Urban Rail Analytics 4(1), 1-19, 2024.
10. Kowalski, B. and Nguyen, T. Passenger arrival regularity at busy platforms: evidence from synthetic timetables. Modelling Transit Demand 11(3), 88-110, 2020.
11. Lopez, C. and Rahman, S. A practical guide to fluid queue bounds for transit planners. Applied Queueing Notes 7(2), 40-66, 2025.
12. "Smith et al. (2023) - platform crowding metrics, working paper" (no journal, no volume, author's note says maybe not needed)
13. Alvarez & Chen 2019 again (duplicate of item 1)
14. chen & okafor, fluid approximations (duplicate of item 3)
