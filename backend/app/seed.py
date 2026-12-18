from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import Exercise

CATALOG = [
    ("Bodyweight squat", "strength", "legs", "beginner", "Feet shoulder-width apart, sit back and down, keep your chest lifted and knees tracking over toes."),
    ("Glute bridge", "strength", "glutes", "beginner", "Lie on your back, feet flat, drive through the heels and squeeze the glutes at the top."),
    ("Forward lunge", "strength", "legs", "beginner", "Step forward, lower until both knees reach about 90 degrees, push back to standing."),
    ("Bulgarian split squat", "strength", "legs", "advanced", "Rear foot elevated on a bench, lower straight down on the front leg."),
    ("Romanian deadlift", "strength", "glutes", "intermediate", "Hinge at the hips with a soft knee bend and a flat back, feel the stretch in the hamstrings."),
    ("Hip thrust", "strength", "glutes", "intermediate", "Upper back on a bench, drive the hips up with a barbell or dumbbell across the hips."),
    ("Donkey kick", "strength", "glutes", "beginner", "On all fours, press one heel toward the ceiling without arching the lower back."),
    ("Fire hydrant", "strength", "glutes", "beginner", "On all fours, lift one knee out to the side while keeping the hips level."),
    ("Push-up", "strength", "chest", "intermediate", "Hands under shoulders, body in one line, lower the chest to the floor and press away."),
    ("Knee push-up", "strength", "chest", "beginner", "Push-up with knees on the floor to build pressing strength."),
    ("Dumbbell shoulder press", "strength", "shoulders", "intermediate", "Press dumbbells overhead from shoulder height without leaning back."),
    ("Lateral raise", "strength", "shoulders", "beginner", "Lift light dumbbells to the sides up to shoulder height with soft elbows."),
    ("Bent-over row", "strength", "back", "intermediate", "Hinge forward and pull the weight toward your ribs, squeezing the shoulder blades."),
    ("Superman hold", "strength", "back", "beginner", "Lie face down and lift arms and legs a few centimeters, hold and breathe."),
    ("Triceps dip", "strength", "arms", "intermediate", "Hands on a bench behind you, bend the elbows back and press up."),
    ("Bicep curl", "strength", "arms", "beginner", "Curl dumbbells up with elbows pinned to your sides and lower slowly."),
    ("Plank", "strength", "core", "beginner", "Forearms on the floor, body in a straight line, brace the abs and hold."),
    ("Side plank", "strength", "core", "intermediate", "Support the body on one forearm and the side of the foot, keep the hips lifted."),
    ("Dead bug", "strength", "core", "beginner", "On your back, lower opposite arm and leg while keeping the lower back pressed down."),
    ("Bicycle crunch", "strength", "core", "beginner", "Alternate elbow to opposite knee with slow, controlled rotation."),
    ("Russian twist", "strength", "core", "intermediate", "Seated with a slight lean back, rotate the torso from side to side."),
    ("Jumping jacks", "cardio", "full_body", "beginner", "Jump feet apart while raising arms overhead, then return."),
    ("High knees", "cardio", "legs", "beginner", "Run in place driving the knees up to hip height."),
    ("Mountain climbers", "cardio", "full_body", "intermediate", "From a high plank, drive the knees toward the chest in quick alternation."),
    ("Burpee", "cardio", "full_body", "advanced", "Drop to a plank, push-up, jump the feet in and finish with a jump."),
    ("Jump rope", "cardio", "full_body", "intermediate", "Light, quick hops with the wrists turning the rope."),
    ("Skater jumps", "cardio", "legs", "intermediate", "Leap side to side landing softly on one leg and swinging the arms."),
    ("Brisk walk", "walking", "full_body", "beginner", "Walk at a pace that raises your heart rate but still lets you talk."),
    ("Stair climbing", "cardio", "legs", "intermediate", "Climb stairs steadily using the whole foot and holding a tall posture."),
    ("Sun salutation", "yoga", "full_body", "beginner", "A flowing sequence linking breath with mountain, forward fold, plank and downward dog."),
    ("Warrior II", "yoga", "legs", "beginner", "Wide stance, front knee bent over the ankle, arms extended and gaze over the front hand."),
    ("Child's pose", "stretching", "back", "beginner", "Sit back on your heels with arms extended forward and rest the forehead down."),
    ("Cat-cow", "stretching", "back", "beginner", "On all fours, alternate between rounding and arching the spine with the breath."),
    ("Pigeon pose", "stretching", "glutes", "intermediate", "Front shin across the mat, back leg extended, fold forward over the front leg."),
    ("Hamstring stretch", "stretching", "legs", "beginner", "Extend one leg and hinge forward with a long spine until you feel a gentle stretch."),
    ("Pilates hundred", "pilates", "core", "intermediate", "Legs raised, head and shoulders lifted, pump the arms for 100 counts with steady breathing."),
    ("Pilates roll-up", "pilates", "core", "intermediate", "Roll up one vertebra at a time from lying to sitting and back down with control."),
    ("Dance cardio freestyle", "dance", "full_body", "beginner", "Move to upbeat music for the whole track, mixing steps and arm patterns."),
]


def seed_catalog(db: Session) -> None:
    if db.scalar(select(func.count()).select_from(Exercise)):
        return
    db.add_all(
        Exercise(name=n, category=c, muscle_group=m, difficulty=d, description=desc)
        for n, c, m, d, desc in CATALOG
    )
    db.commit()
