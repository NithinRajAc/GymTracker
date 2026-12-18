export type DayId =
  | 'day1'
  | 'day2'
  | 'day3'
  | 'day4'
  | 'day5'
  | 'day6';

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
  youtubeUrls: string[];
  instagramUrls: string[];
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
