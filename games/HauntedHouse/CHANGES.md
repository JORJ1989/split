# HauntedHouse - 100 improvements

Honest accounting: 45 gameplay/system changes and 55 per-room signature additions (one per room). The room additions use 8 shared helpers with different positions, colours, timings and captions per room; they are small atmosphere touches, not new puzzles. Not hand-playtested: verified by automated reachability audit, an interaction/event run across all 55 rooms (no page errors) and touch emulation.

## Gameplay & systems
1. H key: hint pointing at the nearest uncollected relic (direction + steps)
2. Hint reveals when a hidden annex needs opening (painting, curtain, shutter)
3. Hint points to the exit once the room is open
4. Hint in the hallway points at the next open door
5. 10-second hint cooldown
6. Gamepad Y button gives a hint
7. Pause-menu Hint button
8. Relic proximity ping (beeps faster as you get close)
9. Setting to turn the ping off
10. Warm screen flash on every relic pickup
11. Rising chord on pickup
12. Relic caption shows progress (n/need)
13. Per-room timer
14. Best time per room saved
15. Clear rank S/A/B/C from time and scares
16. Best rank per room saved
17. Clear message with rank, time and scares
18. Per-room scare counter
19. Total relics found stat (saved)
20. Best time and rank shown when you re-enter a room
21. Title screen stats line
22. Win text uses the real room count (was 'fifteen')
23. Win text shows hints used and S-rank rooms
24. Sprint FOV kick
25. Fear narrows the FOV
26. Movement smoothing (acceleration/deceleration)
27. Idle breathing sway when standing still
28. Auto-pause when the tab is hidden
29. M toggles mute
30. G toggles fullscreen
31. Pause menu shows room, relics, time, scares
32. Restart this room button
33. Unstick me button (back to entrance)
34. Reminder to press H after 60s without progress
35. Automatic hint after 120s without progress
36. Green beacon over the exit once relics are collected
37. Gamepad rumble on scares
38. Direction arrows on sound captions
39. Flashlight flickers under high fear
40. Out-of-bounds rescue back to spawn
41. First-play tutorial message in rooms
42. Run tutorial in the hallway
43. Crosshair on/off setting
44. Locked-door message names the required room
45. HINT button on the touch layout (mirrors for left-handed)

## Room signatures
Each room gets one of: tap, whisper, eyes (vanish when looked at), motes, shadow, sway, figure (visible only when you look away), glint. Exact assignment is in `SIG[0..54]` in index.html.

46. Room 1: tap
47. Room 2: shadow
48. Room 3: glint
49. Room 4: eyes
50. Room 5: sway
51. Room 6: whisper
52. Room 7: motes
53. Room 8: figure
54. Room 9: eyes
55. Room 10: sway
56. Room 11: whisper
57. Room 12: motes
58. Room 13: figure
59. Room 14: tap
60. Room 15: shadow
61. Room 16: glint
62. Room 17: motes
63. Room 18: figure
64. Room 19: tap
65. Room 20: shadow
66. Room 21: glint
67. Room 22: eyes
68. Room 23: sway
69. Room 24: whisper
70. Room 25: shadow
71. Room 26: glint
72. Room 27: eyes
73. Room 28: sway
74. Room 29: whisper
75. Room 30: motes
76. Room 31: figure
77. Room 32: tap
78. Room 33: sway
79. Room 34: whisper
80. Room 35: motes
81. Room 36: figure
82. Room 37: tap
83. Room 38: shadow
84. Room 39: glint
85. Room 40: eyes
86. Room 41: figure
87. Room 42: tap
88. Room 43: shadow
89. Room 44: glint
90. Room 45: eyes
91. Room 46: sway
92. Room 47: whisper
93. Room 48: motes
94. Room 49: glint
95. Room 50: eyes
96. Room 51: sway
97. Room 52: whisper
98. Room 53: motes
99. Room 54: figure
100. Room 55: tap
