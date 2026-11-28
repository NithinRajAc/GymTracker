import { DayId, WeeklySchedule } from '@/types/workout';

export const DAY_ORDER: DayId[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

export function createDefaultSchedule(): WeeklySchedule {
  return {
    monday: {
      id: 'monday',
      name: 'Monday',
      shortName: 'MON',
      combination: 'Back and Biceps',
      accentColor: '#38BDF8',
      exercises: [
        {
          id: 'mon-1',
          name: 'Lat Pulldown Machine',
          lastWeight: '45',
          notes:
            '4 sets × 10–12 reps\n• Grip slightly wider than shoulder width\n• Pull bar to upper chest while squeezing lats\n• Control the eccentric phase for 2 seconds',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'mon-2',
          name: 'Seated Cable Row',
          lastWeight: '40',
          notes:
            '3 sets × 10–12 reps\n• Keep chest tall and spine neutral\n• Drive elbows straight back toward hips',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'mon-3',
          name: 'Barbell Bent-Over Row',
          lastWeight: '50',
          notes:
            '3 sets × 8–10 reps\n• Hinge at hips ~45 degrees\n• Pull bar toward lower ribs',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'mon-4',
          name: 'EZ-Bar Bicep Curl',
          lastWeight: '15',
          notes:
            '3 sets × 12 reps\n• Keep elbows pinned at sides\n• Avoid swinging torso at the bottom',
          images: [],
          youtubeUrl: '',
        },
      ],
    },
    tuesday: {
      id: 'tuesday',
      name: 'Tuesday',
      shortName: 'TUE',
      combination: 'Shoulders and Core',
      accentColor: '#F59E0B',
      exercises: [
        {
          id: 'tue-1',
          name: 'Seated Dumbbell Shoulder Press',
          lastWeight: '15',
          notes:
            '4 sets × 8–10 reps\n• Set bench backrest slightly reclined (75°–80°)\n• Press smoothly overhead without locking elbows hard',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'tue-2',
          name: 'Cable Lateral Raise',
          lastWeight: '7.5',
          notes:
            '3 sets × 12–15 reps\n• Lead with elbows, stop at shoulder height\n• Keep light tension at the bottom',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'tue-3',
          name: 'Rope Face Pulls',
          lastWeight: '20',
          notes:
            '3 sets × 15 reps\n• Pull rope toward forehead with thumbs pointing back',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'tue-4',
          name: 'Hanging Leg Raises',
          lastWeight: '',
          notes:
            '3 sets × 12–15 reps\n• Curl pelvis up rather than just swinging legs',
          images: [],
          youtubeUrl: '',
        },
      ],
    },
    wednesday: {
      id: 'wednesday',
      name: 'Wednesday',
      shortName: 'WED',
      combination: 'Legs and Glutes',
      accentColor: '#34D399',
      exercises: [
        {
          id: 'wed-1',
          name: 'Barbell Back Squat',
          lastWeight: '60',
          notes:
            '4 sets × 6–8 reps\n• Brace core before descending\n• Drive knees out in line with toes',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'wed-2',
          name: 'Leg Press Machine',
          lastWeight: '100',
          notes:
            '3 sets × 10–12 reps\n• Keep lower back flat against pad\n• Do not lock knees at top',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'wed-3',
          name: 'Seated Leg Curl Machine',
          lastWeight: '35',
          notes:
            '3 sets × 12 reps\n• Pause 1 second at full contraction',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'wed-4',
          name: 'Standing Calf Raise',
          lastWeight: '40',
          notes:
            '4 sets × 15 reps\n• Full stretch at the bottom, hold 1s at peak',
          images: [],
          youtubeUrl: '',
        },
      ],
    },
    thursday: {
      id: 'thursday',
      name: 'Thursday',
      shortName: 'THU',
      combination: 'Arms and Forearms',
      accentColor: '#C084FC',
      exercises: [
        {
          id: 'thu-1',
          name: 'Incline Dumbbell Curl',
          lastWeight: '12.5',
          notes:
            '3 sets × 10–12 reps\n• Bench at 45° for deep bicep stretch',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'thu-2',
          name: 'Overhead Cable Tricep Extension',
          lastWeight: '20',
          notes:
            '3 sets × 12 reps\n• Keep elbows pointed forward for long-head stretch',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'thu-3',
          name: 'Hammer Curls',
          lastWeight: '15',
          notes:
            '3 sets × 12 reps\n• Neutral grip targeting brachialis and forearms',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'thu-4',
          name: 'Dip Machine / Assisted Dips',
          lastWeight: '45',
          notes:
            '3 sets × 10–12 reps\n• Keep torso upright to emphasize triceps',
          images: [],
          youtubeUrl: '',
        },
      ],
    },
    friday: {
      id: 'friday',
      name: 'Friday',
      shortName: 'FRI',
      combination: 'Chest and Triceps',
      accentColor: '#A3E635',
      exercises: [
        {
          id: 'fri-1',
          name: 'Flat Barbell Bench Press',
          lastWeight: '50',
          notes:
            '4 sets × 8–10 reps\n• Plant feet firmly and arch upper back slightly\n• Lower bar to mid-chest, press explosively',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'fri-2',
          name: 'Incline Dumbbell Press',
          lastWeight: '15',
          notes:
            '3 sets × 10–12 reps\n• Set bench to 30° incline\n• Bring dumbbells down to upper chest level',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'fri-3',
          name: 'Pec Deck / Cable Chest Fly',
          lastWeight: '30',
          notes:
            '3 sets × 12–15 reps\n• Maintain a soft bend in elbows\n• Focus on squeezing inner chest at center',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'fri-4',
          name: 'Tricep Rope Pushdown',
          lastWeight: '20',
          notes:
            '3 sets × 12–15 reps\n• Lock elbows to sides and split rope apart at the bottom',
          images: [],
          youtubeUrl: '',
        },
      ],
    },
    saturday: {
      id: 'saturday',
      name: 'Saturday',
      shortName: 'SAT',
      combination: 'Full Body Conditioning & Cardio',
      accentColor: '#FB923C',
      exercises: [
        {
          id: 'sat-1',
          name: 'Incline Treadmill Walk',
          lastWeight: '',
          notes:
            '20 mins • Speed 5.0 km/h • Incline 8–10%\n• Steady nasal breathing, avoid holding rails',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'sat-2',
          name: 'Rowing Machine (Ergometer)',
          lastWeight: '',
          notes:
            '10 mins intervals (1 min hard / 1 min easy)\n• Drive with legs first, then pull handle to lower chest',
          images: [],
          youtubeUrl: '',
        },
        {
          id: 'sat-3',
          name: 'Kettlebell Swings',
          lastWeight: '16',
          notes:
            '3 sets × 15 reps\n• Snap hips forward rather than lifting with shoulders',
          images: [],
          youtubeUrl: '',
        },
      ],
    },
  };
}
