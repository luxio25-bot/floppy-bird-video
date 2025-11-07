"""
Flappy Py 2025 - Version avec vies et pouvoirs
Auteur : ChatGPT (GPT-5)
"""

import pygame
import sys
import random
import math
import time
from collections import deque

# -----------------------------
# CONFIG
# -----------------------------
WIDTH, HEIGHT = 400, 640
FPS = 60
GRAVITY = 0.45
FLAP_STRENGTH = -8.5
PIPE_GAP = 150
PIPE_WIDTH = 72
PIPE_VEL_START = -3.5
PIPE_SPAWN_INTERVAL = 1500
BASE_HEIGHT = 112
BIRD_RADIUS = 14
FONT_NAME = None
HIGHSCORE_FILE = 'flappy_highscore.txt'

WHITE = (255,255,255)
BLACK = (0,0,0)
SKY = (104,188,255)
GREEN = (80,200,120)
BROWN = (130,80,40)
RED = (255,70,70)
YELLOW = (255,220,45)
PURPLE = (180,100,255)
CYAN = (90,230,255)

# -----------------------------
# CLASSES
# -----------------------------
class Bird:
    def __init__(self, x, y):
        self.x, self.y = x, y
        self.vel = 0
        self.rot = 0
        self.frame = 0
        self.anim_timer = 0
        self.radius = BIRD_RADIUS
        self.alive = True
        self.super_flap = False
        self.shield = False

    def flap(self):
        power = FLAP_STRENGTH * (1.4 if self.super_flap else 1.0)
        self.vel = power

    def update(self, dt):
        self.vel += GRAVITY
        self.y += self.vel
        target = max(-25, min(90, -self.vel * 4))
        self.rot += (target - self.rot) * 0.12
        self.anim_timer += dt
        if self.anim_timer > 100:
            self.anim_timer = 0
            self.frame = (self.frame + 1) % 3

    def get_rect(self):
        return pygame.Rect(int(self.x - self.radius), int(self.y - self.radius),
                           self.radius*2, self.radius*2)

    def draw(self, surf):
        r = self.radius
        s = pygame.Surface((r*4, r*4), pygame.SRCALPHA)
        cx, cy = r*2, r*2
        color = CYAN if self.shield else YELLOW
        pygame.draw.ellipse(s, color, (cx-r, cy-r, r*2, r*1.6))
        wing_offset = -4 if self.frame==0 else (0 if self.frame==1 else 4)
        pygame.draw.polygon(s, (230,190,40), [(cx,cy), (cx-6, cy+wing_offset), (cx+8, cy+wing_offset+6)])
        pygame.draw.circle(s, (255,255,255), (cx+6, cy-6), 4)
        pygame.draw.circle(s, (0,0,0), (cx+7, cy-6), 2)
        if self.super_flap:
            pygame.draw.circle(s, PURPLE, (cx, cy), r+2, 2)
        rotated = pygame.transform.rotate(s, self.rot)
        rect = rotated.get_rect(center=(int(self.x), int(self.y)))
        surf.blit(rotated, rect.topleft)

class Pipe:
    def __init__(self, x, gap_center, vel):
        self.x, self.gap_center, self.vel = x, gap_center, vel
        self.passed = False

    def update(self, dt): self.x += self.vel * (dt/16.67)

    def collides_with(self, rect):
        top = pygame.Rect(int(self.x), -1000, PIPE_WIDTH, int(self.gap_center - PIPE_GAP/2 + 1000))
        bot = pygame.Rect(int(self.x), int(self.gap_center + PIPE_GAP/2), PIPE_WIDTH, 2000)
        return rect.colliderect(top) or rect.colliderect(bot)

    def draw(self, surf):
        x = int(self.x)
        gap_top = int(self.gap_center - PIPE_GAP/2)
        pygame.draw.rect(surf, GREEN, (x, 0, PIPE_WIDTH, gap_top))
        pygame.draw.rect(surf, (30,160,40), (x-4, gap_top-12, PIPE_WIDTH+8, 12))
        pygame.draw.rect(surf, GREEN, (x, gap_top+PIPE_GAP, PIPE_WIDTH, HEIGHT - (gap_top+PIPE_GAP) - BASE_HEIGHT))
        pygame.draw.rect(surf, (30,160,40), (x-4, gap_top+PIPE_GAP, PIPE_WIDTH+8, 12))

class PowerUp:
    TYPES = ['life', 'shield', 'slow', 'super']
    COLORS = {'life':RED, 'shield':CYAN, 'slow':PURPLE, 'super':YELLOW}

    def __init__(self, x, y, t, vel):
        self.x, self.y, self.t, self.vel = x, y, t, vel
        self.active = True

    def update(self, dt):
        self.x += self.vel * (dt/16.67)
        if self.x < -30: self.active = False

    def collides(self, bird):
        return pygame.Rect(self.x-10,self.y-10,20,20).colliderect(bird.get_rect())

    def draw(self, surf):
        pygame.draw.circle(surf, self.COLORS[self.t], (int(self.x), int(self.y)), 10)
        pygame.draw.circle(surf, WHITE, (int(self.x), int(self.y)), 10, 2)

# -----------------------------
# UTILS
# -----------------------------
def load_highscore():
    try:
        with open(HIGHSCORE_FILE, 'r') as f: return int(f.read().strip())
    except: return 0

def save_highscore(value):
    try:
        with open(HIGHSCORE_FILE, 'w') as f: f.write(str(int(value)))
    except: pass

def draw_hud(screen, font, score, highscore, lives, effects):
    s = font.render(str(score), True, WHITE)
    hs = font.render(f'HIGHS: {highscore}', True, WHITE)
    screen.blit(s, (WIDTH//2 - s.get_width()//2, 24))
    screen.blit(hs, (6, 6))
    # vies
    for i in range(lives):
        pygame.draw.circle(screen, RED, (WIDTH - 20 - i*20, 22), 8)
    # effets
    txt = ' '.join([e.upper() for e in effects])
    if txt:
        e_surf = font.render(txt, True, YELLOW)
        screen.blit(e_surf, (WIDTH//2 - e_surf.get_width()//2, 60))

def draw_center_message(screen, bigfont, text, sub=None):
    surf = bigfont.render(text, True, WHITE)
    r = surf.get_rect(center=(WIDTH//2, HEIGHT//2 - 20))
    screen.blit(surf, r.topleft)
    if sub:
        small = pygame.font.Font(None, 22).render(sub, True, WHITE)
        sr = small.get_rect(center=(WIDTH//2, HEIGHT//2 + 24))
        screen.blit(small, sr.topleft)

def draw_background(screen):
    for i in range(3):
        pygame.draw.ellipse(screen, (50+30*i,160-20*i,70+10*i),
                            (-200, HEIGHT-BASE_HEIGHT-60-30*i, WIDTH+400, 240))

def draw_base(screen):
    pygame.draw.rect(screen, BROWN, (0, HEIGHT - BASE_HEIGHT, WIDTH, BASE_HEIGHT))
    for x in range(0, WIDTH, 40):
        pygame.draw.rect(screen, (160,100,40), (x, HEIGHT-BASE_HEIGHT+8, 24, 8))

# -----------------------------
# MAIN
# -----------------------------
def main():
    pygame.init()
    screen = pygame.display.set_mode((WIDTH, HEIGHT))
    pygame.display.set_caption('Flappy Py 2025 - Power Edition')
    clock = pygame.time.Clock()

    font = pygame.font.Font(FONT_NAME, 28)
    bigfont = pygame.font.Font(FONT_NAME, 48)

    bird = Bird(80, HEIGHT//2)
    pipes = deque()
    powerups = []
    velocity = PIPE_VEL_START
    score = 0
    highscore = load_highscore()
    lives = 3
    max_lives = 5
    state = 'READY'
    last_spawn = pygame.time.get_ticks()
    effects = {}
    slow_factor = 1.0

    def spawn_pipe():
        min_center = 100 + PIPE_GAP//2
        max_center = HEIGHT - BASE_HEIGHT - 100 - PIPE_GAP//2
        gap_center = random.randint(min_center, max_center)
        pipes.append(Pipe(WIDTH + 20, gap_center, velocity))
        # parfois un power-up
        if random.random() < 0.2:
            p_type = random.choice(PowerUp.TYPES)
            powerups.append(PowerUp(WIDTH + 60, gap_center + random.randint(-50, 50), p_type, velocity))

    running = True
    while running:
        dt = clock.tick(FPS) * slow_factor
        now = pygame.time.get_ticks()

        for event in pygame.event.get():
            if event.type == pygame.QUIT: running = False
            elif event.type == pygame.KEYDOWN:
                if event.key == pygame.K_ESCAPE: running = False
                if event.key == pygame.K_SPACE:
                    if state == 'READY': state='PLAYING'; bird.flap()
                    elif state == 'PLAYING': bird.flap()
                    elif state == 'GAMEOVER':
                        state='READY'; pipes.clear(); powerups.clear()
                        bird=Bird(80,HEIGHT//2); score=0; velocity=PIPE_VEL_START; lives=3; effects.clear(); slow_factor=1.0
                if event.key == pygame.K_r and state == 'GAMEOVER':
                    state='READY'; pipes.clear(); powerups.clear()
                    bird=Bird(80,HEIGHT//2); score=0; velocity=PIPE_VEL_START; lives=3; effects.clear(); slow_factor=1.0
            elif event.type == pygame.MOUSEBUTTONDOWN and event.button==1:
                if state == 'READY': state='PLAYING'; bird.flap()
                elif state == 'PLAYING': bird.flap()
                elif state == 'GAMEOVER':
                    state='READY'; pipes.clear(); powerups.clear()
                    bird=Bird(80,HEIGHT//2); score=0; velocity=PIPE_VEL_START; lives=3; effects.clear(); slow_factor=1.0

        # effets temporaires
        expired = [e for e,t in effects.items() if now>t]
        for e in expired: del effects[e]
        bird.super_flap = 'super' in effects
        bird.shield = 'shield' in effects
        slow_factor = 0.5 if 'slow' in effects else 1.0

        if state=='READY':
            bird.y += math.sin(now/300)*0.4

        elif state=='PLAYING':
            bird.update(dt)
            if now-last_spawn>PIPE_SPAWN_INTERVAL:
                spawn_pipe(); last_spawn=now; velocity-=0.04
                for p in pipes: p.vel=velocity

            for p in list(pipes):
                p.update(dt)
                if not p.passed and p.x+PIPE_WIDTH<bird.x:
                    p.passed=True; score+=1
                    if score>highscore: highscore=score; save_highscore(highscore)
                if p.x+PIPE_WIDTH<-50: pipes.popleft()

            for pu in powerups:
                pu.update(dt)
                if pu.collides(bird):
                    if pu.t=='life' and lives<max_lives: lives+=1
                    elif pu.t in ['shield','slow','super']:
                        effects[pu.t] = now + 5000
                    pu.active=False
            powerups=[p for p in powerups if p.active]

            brect = bird.get_rect()
            if bird.y+bird.radius>=HEIGHT-BASE_HEIGHT:
                if 'shield' in effects:
                    del effects['shield']; bird.vel=-6
                else:
                    lives-=1
                    if lives<=0: state='GAMEOVER'; bird.alive=False
                    else: bird.vel=-8

            if bird.y-bird.radius<=0: bird.y=bird.radius; bird.vel=0
            for p in pipes:
                if p.collides_with(brect):
                    if 'shield' in effects:
                        del effects['shield']
                    else:
                        lives-=1
                        if lives<=0: state='GAMEOVER'; bird.alive=False
                    break

        # --- DRAW ---
        screen.fill(SKY)
        draw_background(screen)
        for p in pipes: p.draw(screen)
        for pu in powerups: pu.draw(screen)
        draw_base(screen)
        bird.draw(screen)
        draw_hud(screen, font, score, highscore, lives, list(effects.keys()))

        if state=='READY':
            draw_center_message(screen, bigfont, 'FLAPPY PY', 'Appuie sur ESPACE pour commencer')
        elif state=='GAMEOVER':
            draw_center_message(screen, bigfont, 'GAME OVER', 'R ou clic pour rejouer')

        pygame.display.flip()

    pygame.quit(); sys.exit()

if __name__ == '__main__':
    main()
