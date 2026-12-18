import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { createDefaultSchedule, DAY_ORDER } from '@/data/sampleWorkouts';
import { DayId, Exercise, ExerciseImage, WeeklySchedule, WorkoutDay } from '@/types/workout';
import { deletePersistedImage } from '@/utils/imageStorage';

const STORAGE_KEY = '@gymtracker/weekly_schedule_v1';

const LEGACY_KEY_FOR_DAY: Record<DayId, string> = {
  day1: 'monday',
  day2: 'tuesday',
  day3: 'wednesday',
  day4: 'thursday',
  day5: 'friday',
  day6: 'saturday',
};

const LEGACY_WEEKDAY_NAME: Record<DayId, string> = {
  day1: 'Monday',
  day2: 'Tuesday',
  day3: 'Wednesday',
  day4: 'Thursday',
  day5: 'Friday',
  day6: 'Saturday',
};

interface WorkoutContextValue {
  schedule: WeeklySchedule;
  isLoading: boolean;
  updateDayName: (dayId: DayId, name: string) => void;
  updateDayCombination: (dayId: DayId, combination: string) => void;
  addExercise: (dayId: DayId, name: string) => Exercise;
  updateExercise: (
    dayId: DayId,
    exerciseId: string,
    patch: Partial<Omit<Exercise, 'id'>>
  ) => void;
  deleteExercise: (dayId: DayId, exerciseId: string) => void;
  addExerciseImages: (dayId: DayId, exerciseId: string, uris: string[]) => void;
  removeExerciseImage: (
    dayId: DayId,
    exerciseId: string,
    imageId: string
  ) => void;
  resetToDefaults: () => Promise<void>;
}

const WorkoutContext = createContext<WorkoutContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function mergeWithDefaults(parsed: Record<string, unknown>): {
  schedule: WeeklySchedule;
  migratedFromLegacy: boolean;
} {
  const defaults = createDefaultSchedule();
  const merged = { ...defaults };
  let migratedFromLegacy = false;

  for (const dayId of DAY_ORDER) {
    const directDay = parsed[dayId];
    const legacyKey = LEGACY_KEY_FOR_DAY[dayId];
    const legacyDay = parsed[legacyKey];
    const isFromLegacy = !directDay && Boolean(legacyDay);
    const savedDay = (directDay ?? legacyDay) as Partial<WorkoutDay> | undefined;

    if (isFromLegacy) {
      migratedFromLegacy = true;
    }

    if (savedDay && typeof savedDay === 'object') {
      const savedName =
        typeof savedDay.name === 'string' ? savedDay.name.trim() : '';
      const shouldUseDefaultDayName =
        !savedName ||
        (isFromLegacy && savedName === LEGACY_WEEKDAY_NAME[dayId]);

      merged[dayId] = {
        ...defaults[dayId],
        name: shouldUseDefaultDayName ? defaults[dayId].name : savedName,
        combination:
          typeof savedDay.combination === 'string'
            ? savedDay.combination
            : defaults[dayId].combination,
        exercises: Array.isArray(savedDay.exercises)
          ? savedDay.exercises.map((ex) => ({
              id: typeof ex.id === 'string' ? ex.id : makeId(dayId),
              name: typeof ex.name === 'string' ? ex.name : 'Unnamed Exercise',
              lastWeight: typeof ex.lastWeight === 'string' ? ex.lastWeight : '',
              notes: typeof ex.notes === 'string' ? ex.notes : '',
              images: Array.isArray(ex.images) ? ex.images : [],
              youtubeUrl: typeof ex.youtubeUrl === 'string' ? ex.youtubeUrl : '',
            }))
          : defaults[dayId].exercises,
      };
    }
  }

  return { schedule: merged, migratedFromLegacy };
}

export function WorkoutProvider({ children }: { children: React.ReactNode }) {
  const [schedule, setSchedule] = useState<WeeklySchedule>(createDefaultSchedule);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && mounted) {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          const { schedule: nextSchedule, migratedFromLegacy } =
            mergeWithDefaults(parsed);
          setSchedule(nextSchedule);
          if (migratedFromLegacy) {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextSchedule));
          }
        }
      } catch {
        // Keep defaults if storage read fails
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const persistSchedule = useCallback((next: WeeklySchedule) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {
      // Non-fatal persistence error
    });
  }, []);

  const updateSchedule = useCallback(
    (updater: (prev: WeeklySchedule) => WeeklySchedule) => {
      setSchedule((prev) => {
        const next = updater(prev);
        persistSchedule(next);
        return next;
      });
    },
    [persistSchedule]
  );

  const updateDayName = useCallback(
    (dayId: DayId, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      updateSchedule((prev) => ({
        ...prev,
        [dayId]: {
          ...prev[dayId],
          name: trimmed,
        },
      }));
    },
    [updateSchedule]
  );

  const updateDayCombination = useCallback(
    (dayId: DayId, combination: string) => {
      updateSchedule((prev) => ({
        ...prev,
        [dayId]: {
          ...prev[dayId],
          combination: combination.trim(),
        },
      }));
    },
    [updateSchedule]
  );

  const addExercise = useCallback(
    (dayId: DayId, name: string): Exercise => {
      const newExercise: Exercise = {
        id: makeId(dayId),
        name: name.trim(),
        lastWeight: '',
        notes: '',
        images: [],
        youtubeUrl: '',
      };

      updateSchedule((prev) => ({
        ...prev,
        [dayId]: {
          ...prev[dayId],
          exercises: [...prev[dayId].exercises, newExercise],
        },
      }));

      return newExercise;
    },
    [updateSchedule]
  );

  const updateExercise = useCallback(
    (
      dayId: DayId,
      exerciseId: string,
      patch: Partial<Omit<Exercise, 'id'>>
    ) => {
      updateSchedule((prev) => ({
        ...prev,
        [dayId]: {
          ...prev[dayId],
          exercises: prev[dayId].exercises.map((ex) =>
            ex.id === exerciseId ? { ...ex, ...patch } : ex
          ),
        },
      }));
    },
    [updateSchedule]
  );

  const deleteExercise = useCallback(
    (dayId: DayId, exerciseId: string) => {
      updateSchedule((prev) => {
        const target = prev[dayId].exercises.find((ex) => ex.id === exerciseId);
        target?.images.forEach((img) => deletePersistedImage(img.uri));

        return {
          ...prev,
          [dayId]: {
            ...prev[dayId],
            exercises: prev[dayId].exercises.filter((ex) => ex.id !== exerciseId),
          },
        };
      });
    },
    [updateSchedule]
  );

  const addExerciseImages = useCallback(
    (dayId: DayId, exerciseId: string, uris: string[]) => {
      if (uris.length === 0) return;

      const newImages: ExerciseImage[] = uris.map((uri) => ({
        id: makeId('img'),
        uri,
        createdAt: Date.now(),
      }));

      updateSchedule((prev) => ({
        ...prev,
        [dayId]: {
          ...prev[dayId],
          exercises: prev[dayId].exercises.map((ex) =>
            ex.id === exerciseId
              ? { ...ex, images: [...ex.images, ...newImages] }
              : ex
          ),
        },
      }));
    },
    [updateSchedule]
  );

  const removeExerciseImage = useCallback(
    (dayId: DayId, exerciseId: string, imageId: string) => {
      updateSchedule((prev) => {
        const exercise = prev[dayId].exercises.find((ex) => ex.id === exerciseId);
        const targetImage = exercise?.images.find((img) => img.id === imageId);
        if (targetImage) {
          deletePersistedImage(targetImage.uri);
        }

        return {
          ...prev,
          [dayId]: {
            ...prev[dayId],
            exercises: prev[dayId].exercises.map((ex) =>
              ex.id === exerciseId
                ? {
                    ...ex,
                    images: ex.images.filter((img) => img.id !== imageId),
                  }
                : ex
            ),
          },
        };
      });
    },
    [updateSchedule]
  );

  const resetToDefaults = useCallback(async () => {
    for (const dayId of DAY_ORDER) {
      schedule[dayId].exercises.forEach((ex) =>
        ex.images.forEach((img) => deletePersistedImage(img.uri))
      );
    }
    const fresh = createDefaultSchedule();
    setSchedule(fresh);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  }, [schedule]);

  return (
    <WorkoutContext.Provider
      value={{
        schedule,
        isLoading,
        updateDayName,
        updateDayCombination,
        addExercise,
        updateExercise,
        deleteExercise,
        addExerciseImages,
        removeExerciseImage,
        resetToDefaults,
      }}
    >
      {children}
    </WorkoutContext.Provider>
  );
}

export function useWorkouts(): WorkoutContextValue {
  const ctx = useContext(WorkoutContext);
  if (!ctx) {
    throw new Error('useWorkouts must be used within a WorkoutProvider');
  }
  return ctx;
}
