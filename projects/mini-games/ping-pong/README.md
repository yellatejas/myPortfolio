# Ping Pong · Spin Club

**[Play Ping Pong in your browser](https://yellatejas.github.io/myPortfolio/projects/mini-games/ping-pong/)**

Play a game of table tennis against the computer or a friend on the same keyboard. Open **[index.html](index.html)** in a browser. The game runs offline without any installation or build tools.

| Pick an opponent | Play a rally |
| --- | --- |
| ![Main menu with computer and two-player modes and three difficulty levels](screenshots/menu.png) | ![Ball clearing the net between the near red paddle and the far black paddle](screenshots/rally.png) |

## Two-player split screen

Choose **2 Players** and start the game. Player 1 sees the table from the red end and Player 2 from the black end. Your paddle is always at the bottom of your own view. The two views share the same ball and scoreboard. On narrow portrait screens, Player 1’s view sits above Player 2’s.

![Player 1 on the left and Player 2 on the right see the same rally from opposite ends of the table.](screenshots/two-player.png)

## Controls

| Action | Control |
| --- | --- |
| Move against the computer | Mouse, drag, A/D, or left/right arrows |
| Player 1, red paddle at the bottom | A and D |
| Player 2, black paddle at the top | Left and right arrows |
| Serve for either player | Space or the Serve button |
| Pause or resume | P or Escape |
| Start over | Restart |
| Change mode or difficulty | Pause, then Main menu |

The computer serves automatically. Your paddle swings when the ball reaches it after a legal bounce. Track the shadow to judge where the ball is headed. Line up the middle of the paddle for a controlled return. Move sideways at contact to aim toward a corner. On Hard, try switching corners before the computer recovers.

## Scoring

Each match is one game. Win a point on every rally except a let. The first player to reach 11 with a two-point lead wins. At 10–10, keep playing until someone leads by two. The serve switches every two points, then every point from 10–10.

The first server is picked at random. A serve bounces on the server’s half and then the receiver’s half. A serve that clips the net and lands correctly is replayed. During a rally, a return must land on the other side. The game handles the toss and swing timing for you.

## How the code works

Start with [index.html](index.html). It defines the menu, scoreboard, drawing area, and buttons. The browser loads three small scripts in order.

1. [physics.js](physics.js) sets the table dimensions, ball movement, collisions, computer opponents, and scoring. The ball moves across the table, along its length, and up or down. Gravity pulls it down, and each bounce reverses its vertical speed while taking away some energy.
2. [court.js](court.js) draws the court, net, paddles, ball, and shadow on a 2D canvas for each player. The `project()` function makes objects appear smaller as they move away.
3. [game.js](game.js) reads controls and runs the game. Follow `prepareServe()`, `startRally()`, and `handleEvent()` to trace one point. The game checks movement 240 times per second of simulation, then draws the current position on each browser frame.

[styles.css](styles.css) controls the layout. The menu illustration and badge are in [rally.svg](rally.svg) and [logo.svg](logo.svg). The [fonts folder](fonts/) includes Anton and DM Sans with their licenses. The browser generates the sound effects.

## First experiment

Find `opponents` near the top of [physics.js](physics.js). Increase Easy’s `reaction` from `0.29` to `0.41`, save, and refresh. The opponent now waits an extra 0.12 seconds before moving. Try the same shot toward a corner and watch how that changes the rally.
