export type DayId =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday';

export interface ExerciseImage {
  id: string;
  uri: string;
  createdAt: number;
}

export interface Exercise {
  id: string;
  name: string;
  lastWeight: string;
  notes: string;
  images: ExerciseImage[];
  youtubeUrl: string;
}

export interface WorkoutDay {
  id: DayId;
  name: string;
  shortName: string;
  combination: string;
  accentColor: string;
  exercises: Exercise[];
}

export type WeeklySchedule = Record<DayId, WorkoutDay>;
