"""
LESSON: 3.6 - Time
EXERCISE: Code Your Own

TITLE: [Stickman Bow!]
DESCRIPTION: [Survive the wrath of The Arena! As the ultamite stickman archer, you need to defeat the enemy 
archers and defend yourself against their deathly arrows as well!]
"""

# Import libraries
import pygame, tsk, random, math, time

# Setup
pygame.init()
screen_width = 800
screen_height = 600
w = pygame.display.set_mode((screen_width, screen_height))
w.fill((200, 255, 200)) 

# Game instructions 
print("=== STICKMAN BOW ===")
print("INSTRUCTIONS:")
print("W/S: Adjust your aim up/down")
print("SPACE: Fire arrow at enemies")
print()
print("GAME FEATURES:")
print("- Green apples restore health")
print("- Boss appears every 10 shots (bigger, orange)")
print("- Survive enemy archers")
print("- Only way to defeat the enemies is to hit their heads")
print("Game starts in 3 seconds...")
pygame.time.wait(3000)
print("\n" * 50)

# Gameplay Images
background = pygame.image.load("Arena.jpg")
background = pygame.transform.scale(background, (screen_width, screen_height))
arrow_img = pygame.image.load("ArrowSide.png")
arrow_img = pygame.transform.scale(arrow_img, (int(96), int(20)))  # Typecast 1.2
bow_img = pygame.image.load("Bow.png")
bow_img = pygame.transform.scale(bow_img, (int(100), int(12)))     # Typecast 1.2
bow_img = pygame.transform.rotate(bow_img, 270)

# === GAME VARIABLES ===
score = 0
health = 5
shots_fired = 0
aim_noise = 120.0     
min_aim_noise = 10.0

# Player bow controls
bow_y = 300.0
bow_x = 100
angle = 0

# Player arrow
arrow_flying = False
arrow_x = bow_x
arrow_y = bow_y

# Enemy archer settings
enemy_radius = 25
boss_radius = 40
enemy_x = 600.0
enemy_y = 300.0
min_dist = 250
enemy_is_boss = False

# Enemy arrow
enemy_arrow_flying = False
enemy_arrow_x = 0
enemy_arrow_y = 0
enemy_arrow_dx = 0
enemy_arrow_dy = 0

# Apple health pickup
apple_radius = 15
apple_x = 400.0
apple_y = 200.0
apple_alive = True

# === HELPER FUNCTIONS ===
def spawn_enemy_far(is_boss=False):
    # Spawn enemy at safe distance from player 
    global enemy_x, enemy_y, enemy_is_boss
    enemy_is_boss = is_boss
    
    # Keep spawning until far enough from player 
    while True:
        enemy_x = random.randint(300, 750)
        enemy_y = random.randint(300, 400)
        dx = enemy_x - 50
        dy = enemy_y - 300
        dist = math.sqrt(dx * dx + dy * dy)
        if dist >= min_dist:  
            break

def spawn_apple():
    # Spawn apple at random safe position
    global apple_x, apple_y, apple_alive
    apple_alive = True
    apple_x = random.randint(400, 700)
    apple_y = random.randint(50, 550)

# Initialize game (spawn first enemy and apple)
spawn_enemy_far(False)
spawn_apple()

# === MAIN GAME LOOP===
clock = pygame.time.Clock()
running = True

while running:
    clock.tick(60)
    delta_time = clock.get_time() / 1000.0 

    # === HANDLE EVENTS ===
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False  

    # === KEYBOARD INPUT ===
    keys_pressed = tsk.get_key_pressed  
    
    # Aim up/down with bounds checking
    if keys_pressed(pygame.K_w) and bow_y > 200:
        bow_y -= 3
        angle -= 1
    
    elif keys_pressed(pygame.K_s) and bow_y < 400:  
        bow_y += 3
        angle += 1
    else:  
        # Smooth angle recovery when not moving
        if angle > 0:
            angle -= 0.5
        elif angle < 0:
            angle += 0.5

    # Fire arrow 
    if keys_pressed(pygame.K_SPACE) and not arrow_flying:
        arrow_flying = True
        arrow_x = bow_x
        arrow_y = bow_y
        shots_fired += 1  

    # === UPDATE PLAYER ARROW ===
    if arrow_flying:
        arrow_x += 10  
        arrow_y += angle * 0.2

        # Check off-screen bounds
        if arrow_x > screen_width or arrow_y < 0 or arrow_y > screen_height:
            arrow_flying = False

        # Enemy collision 
        current_radius = boss_radius if enemy_is_boss else enemy_radius
        dx = arrow_x - enemy_x
        dy = arrow_y - enemy_y
        distance = math.sqrt(dx * dx + dy * dy)
        
        if distance < current_radius + 8:
            print("✓ Arrow HIT at ("+str(arrow_x)+", "+str(arrow_y)+")!")  
            arrow_flying = False
            
            if enemy_is_boss:
                
                score += 5
                print("🏆 BOSS DEFEATED! Score:"+ str(score))
                spawn_enemy_far(False) 
            else:
                score += 1
                print("Enemy down! Score:"+ str(score))
                # Boss every 10 shots 
                if shots_fired % 10 == 0:
                    spawn_enemy_far(True)
                else:
                    spawn_enemy_far(False)

        # Apple collision 
        if apple_alive:
            ax = arrow_x - apple_x
            ay = arrow_y - apple_y
            if math.sqrt(ax * ax + ay * ay) < apple_radius + 10:
                apple_alive = False
                health += 1
                print("🍎 Apple collected! Health:"+ str(health))
                pygame.time.wait(300)
                spawn_apple()

    # === ENEMY AI SHOOTING ===
    if not enemy_arrow_flying and random.randint(0, 80) == 0:
        enemy_arrow_flying = True
        enemy_arrow_x = enemy_x
        enemy_arrow_y = enemy_y + (boss_radius if enemy_is_boss else enemy_radius)

        # Bad aim: noisy target around player center
        target_x = 50 + random.randint(int(-aim_noise), int(aim_noise))  # Typecast 1.2
        target_y = 300 + random.randint(int(-aim_noise), int(aim_noise))

        dir_x = target_x - enemy_arrow_x
        dir_y = target_y - enemy_arrow_y
        length = math.sqrt(dir_x * dir_x + dir_y * dir_y)
        if length == 0:
            length = 1
        enemy_arrow_dx = dir_x / length
        enemy_arrow_dy = dir_y / length

    # Update enemy arrow
    if enemy_arrow_flying:
        speed = 9 if enemy_is_boss else 6
        enemy_arrow_x += enemy_arrow_dx * speed
        enemy_arrow_y += enemy_arrow_dy * speed

        if (enemy_arrow_x < 0 or enemy_arrow_x > screen_width or
            enemy_arrow_y < 0 or enemy_arrow_y > screen_height):  
            enemy_arrow_flying = False

        # Hit player?
        px = enemy_arrow_x - 50
        py = enemy_arrow_y - 300
        if math.sqrt(px * px + py * py) < 30:
            enemy_arrow_flying = False
            health -= 1
            print("💥 HIT! Health:"+ str(health))
            aim_noise = max(min_aim_noise, aim_noise - 15)  

            if health <= 0:
                print("💀 GAME OVER! Final Score:"+ str(score))
                running = False

    # === RENDERING ===
    w.fill((200, 255, 200))  

    if background is not None:
        w.blit(background, (0, 0))

    # === DRAW PLAYER ===
    pygame.draw.circle(w, (0, 0, 0), (50, 300), 30)           
    pygame.draw.line(w, (0, 0, 0), (50, 330), (50, 400), 4)  
    pygame.draw.line(w, (0, 0, 0), (50, 400), (30, 450), 4)  
    pygame.draw.line(w, (0, 0, 0), (50, 400), (70, 450), 4)  

    # Animated bow aim line
    bow_tip_y = int(bow_y + 40)  # Typecast 1.2
    pygame.draw.line(w, (139, 69, 19), (50, 340), (100, bow_tip_y), 4)  

    if bow_img is not None:
        w.blit(bow_img, (int(bow_x - 20), int(bow_y)))  

    # Player arrow (animated)
    if arrow_flying:
        if arrow_img:
            w.blit(arrow_img, (int(arrow_x), int(arrow_y)))
        else:
            pygame.draw.line(w, (150, 0, 0), (int(arrow_x), int(arrow_y)), 
                           (int(arrow_x + 30), int(arrow_y)), 4)

    # === DRAW ENEMY ARCHER ===
    color = (255, 100, 0) if enemy_is_boss else (255, 0, 0)  
    current_radius = boss_radius if enemy_is_boss else enemy_radius
    
    # Enemy head
    pygame.draw.circle(w, color, (int(enemy_x), int(enemy_y)), current_radius)
    # Enemy body (thicker for boss)
    body_thickness = 6 if enemy_is_boss else 4
    pygame.draw.line(w, color, (int(enemy_x), int(enemy_y) + current_radius), (int(enemy_x), int(enemy_y) + current_radius + (80 if enemy_is_boss else 60)), body_thickness)
    # Enemy arms
    arm_length = 40 if enemy_is_boss else 30
    pygame.draw.line(w, color, (int(enemy_x), int(enemy_y) + current_radius + (25 if enemy_is_boss else 20)), (int(enemy_x) - arm_length, int(enemy_y) + current_radius + (50 if enemy_is_boss else 40)), body_thickness)
    pygame.draw.line(w, color, (int(enemy_x), int(enemy_y) + current_radius + (25 if enemy_is_boss else 20)), (int(enemy_x) + arm_length, int(enemy_y) + current_radius + (50 if enemy_is_boss else 40)), body_thickness)
    # Enemy legs
    leg_length = 25 if enemy_is_boss else 20
    pygame.draw.line(w, color, (int(enemy_x), int(enemy_y) + current_radius + (80 if enemy_is_boss else 60)), (int(enemy_x) - leg_length, int(enemy_y) + current_radius + (110 if enemy_is_boss else 90)), body_thickness)
    pygame.draw.line(w, color, (int(enemy_x), int(enemy_y) + current_radius + (80 if enemy_is_boss else 60)), (int(enemy_x) + leg_length, int(enemy_y) + current_radius + (110 if enemy_is_boss else 90)), body_thickness)

    # Enemy arrow
    if enemy_arrow_flying:
        pygame.draw.line(w, color, (int(enemy_arrow_x), int(enemy_arrow_y)), (int(enemy_arrow_x - 20), int(enemy_arrow_y)), 4)

    # Apple (green health pickup)
    if apple_alive:
        pygame.draw.circle(w, (0, 200, 0), (int(apple_x), int(apple_y)), apple_radius)

    pygame.display.flip() 

# Turn in your Coding Exercise.
 