# 3dShell01: 100 improvements

## Fixes
1. D now only moves right; debug moved to B
2. Ctrl/Cmd/Alt browser shortcuts are no longer captured
3. Arrow keys adjust a focused slider instead of moving the player
4. Space no longer re-presses the last clicked button
5. Cancelled touches no longer leave the stick or jump stuck
6. Lifting one finger no longer ends another finger's jump or drag
7. Camera drag works on browsers without movementX/Y
8. Turning shadows off and on now updates materials
9. Rebuilding the world frees the old meshes
10. Variety sliders rebuild once after dragging, not on every step
11. Rebuilt objects appear in place immediately
12. Objects stay inside the boundary when placed
13. Sparks freeze while paused
14. Orbs and power-ups freeze while paused
15. Tab hidden pauses the game
16. Losing focus clears held keys, stick and jump
17. Message if the 3D library cannot load, with Retry
18. Message if WebGL is unavailable
19. Recovery notice after a lost graphics context
20. Right-click menu no longer interrupts play

## Gameplay
21. Double jump
22. Dash (X, DASH button, gamepad X)
23. Dash cooldown
24. Sprint stamina
25. Combo chain
26. Score multiplier up to x5
27. Levels every 25 orbs
28. Gold gems worth 100
29. Shield power-up
30. Magnet power-up
31. Double score power-up
32. Speed power-up
33. Extra life power-up
34. Time attack mode
35. Time bonus on level up in time attack
36. Zen mode
37. Easy, normal and hard difficulty
38. Two seconds of safety at the start
39. Stronger knockback that is not cancelled by steering
40. Hits reset the combo
41. Blocks sit at varied angles
42. New world button

## Look and sound
43. Star field
44. Visible boundary wall
45. Shield bubble
46. Player faces its travel direction
47. Stretch while in the air
48. Burst on double jump, dash and hit
49. Camera shake on hit
50. Red flash on hit
51. Wider view while sprinting
52. Orb sound that rises with the combo
53. Gold, power-up and level-up sounds
54. Jump, landing and dash sounds
55. Hit and game-over sounds
56. Mute button and M key
57. Volume slider
58. Vibration on hit

## Screens and HUD
59. First-visit How to play
60. Help from pause menu or H
61. Pause menu with Resume, Restart, Settings, Help, Catalog
62. Game-over summary with level, orbs, combo, hits and time
63. Best score per mode and difficulty
64. New best marker
65. Play again button
66. Copy score button
67. Radar that turns with the camera
68. Level progress, clock and combo in the HUD
69. Active power-up timers
70. Dash readiness and stamina bar
71. Optional FPS readout
72. Short on-screen notices
73. Confirm before restarting a scored round

## Controls and camera
74. Analog round touch stick with a moving knob
75. Stick dead zone and size setting
76. Touch RUN toggle
77. Pinch to zoom
78. Top view (V)
79. Camera reset (C or double-click)
80. Camera distance setting
81. Invert drag option
82. Gamepad D-pad and right-stick height
83. Gamepad confirm on menus and connect/disconnect notices
84. Fullscreen button with a notice when unavailable

## Settings and accessibility
85. Settings are saved
86. Reset settings
87. Clear best scores
88. Settings pause the game; Esc or Close returns
89. Reduce motion option, following the system setting
90. High contrast panels
91. Large score text
92. Left-handed touch layout
93. Screen-reader labels and notices, visible focus outlines

## Phones and performance
94. Safe-area spacing for notched screens
95. Small-screen layout; touch controls hide in menus
96. Only nearby orbs are animated
97. Collision checks skip distant objects
98. HUD updates only when needed, camera reuses vectors
99. Auto quality lowers resolution on slow devices
100. Title, description, icon and theme colour

## Terrain and characters (later update)
101. Real terrain replaces the flat grid: rolling hills that rise toward the edges
102. Ground is coloured by height and slope (grass, meadow, dirt, rock, sand)
103. Forest, rock outcrops and a mountain ring beyond the wall (decor only)
104. Player, blocks and orbs sit on the terrain height
105. Shapes replaced by ten merged character figures (person, knight, wizard, robot, owl, penguin, ghost, cat, bear, alien)
106. Palette colour tints the white body parts; dark accents keep their colour
107. Boundary wall is built in pieces that follow the terrain
108. Labels say "characters" and "player character" instead of "shapes"
109. V cycles five views: Follow, Top, Low (near the ground), Orbit (slowly circles the character) and First-person

## Second pass: radar, sprites, shadow
110. Radar is a round scope with range rings, a rotating sweep and a north marker
111. Radar icons differ by kind: orbs, red blocks, gold diamonds and coloured power-up rings
112. Gold and power-ups have soft additive glow sprites that pulse
113. The player casts a contact shadow that shrinks as the character jumps

## Touch pass
- Stick follows a drifting thumb, edge of the stick sprints
- Touch look acceleration
- Left-handed mode mirrors all buttons and the stick
- DASH moved out from under the minimap
- Menus scroll on touch, bigger tap targets, press feedback
- Opaque overlay backdrop on short screens
