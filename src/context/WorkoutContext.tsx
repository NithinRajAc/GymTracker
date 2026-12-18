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
const ORDER_STORAGE_KEY = '@gymtracker/day_order_v1';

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

const LEGACY_TO_DAY_ID: Record<string, DayId> = {
  monday: 'day1',
  tuesday: 'day2',
  wednesday: 'day3',
  thursday: 'day4',
  friday: 'day5',
  saturday: 'day6',
};

interface WorkoutContextValue {
  schedule: WeeklySchedule;
  dayOrder: DayId[];
  isLoading: boolean;
  reorderDays: (fromIndex: number, toIndex: number) => void;
  reorderExercises: (dayId: DayId, fromIndex: number, toIndex: number) => void;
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

function reorderList<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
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
          ? savedDay.exercises.map((ex) => {
              const legacyEx = ex as Partial<Exercise> & {
                youtubeUrl?: unknown;
              };
              const migratedUrls = Array.isArray(legacyEx.youtubeUrls)
                ? legacyEx.youtubeUrls.filter(
                    (u): u is string =>
                      typeof u === 'string' && u.trim().length > 0
                  )
                : typeof legacyEx.youtubeUrl === 'string' &&
                    legacyEx.youtubeUrl.trim().length > 0
                  ? [legacyEx.youtubeUrl.trim()]
                  : [];

              return {
                id: typeof ex.id === 'string' ? ex.id : makeId(dayId),
                name: typeof ex.name === 'string' ? ex.name : 'Unnamed Exercise',
                lastWeight:
                  typeof ex.lastWeight === 'string' ? ex.lastWeight : '',
                notes: typeof ex.notes === 'string' ? ex.notes : '',
                images: Array.isArray(ex.images) ? ex.images : [],
                youtubeUrls: migratedUrls,
                instagramUrls: Array.isArray(legacyEx.instagramUrls)
                  ? legacyEx.instagramUrls.filter(
                      (u): u is string =>
                        typeof u === 'string' && u.trim().length > 0
                    )
                  : [],
              };
            })
          : defaults[dayId].exercises,
      };
    }
  }

  return { schedule: merged, migratedFromLegacy };
}

function normalizeDayOrder(rawOrder: unknown): DayId[] {
  if (!Array.isArray(rawOrder)) return DAY_ORDER;
  const seen = new Set<DayId>();
  const normalized: DayId[] = [];

  for (const item of rawOrder) {
    if (typeof item !== 'string') continue;
    const mapped = DAY_ORDER.includes(item as DayId)
      ? (item as DayId)
      : LEGACY_TO_DAY_ID[item];
    if (mapped && !seen.has(mapped)) {
      seen.add(mapped);
      normalized.push(mapped);
    }
  }

  for (const dayId of DAY_ORDER) {
    if (!seen.has(dayId)) {
      normalized.push(dayId);
    }
  }

  return normalized;
}

export function WorkoutProvider({ children }: { children: React.ReactNode }) {
  const [schedule, setSchedule] = useState<WeeklySchedule>(createDefaultSchedule);
  const [dayOrder, setDayOrder] = useState<DayId[]>(DAY_ORDER);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [rawSchedule, rawOrder] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          AsyncStorage.getItem(ORDER_STORAGE_KEY),
        ]);
        if (rawSchedule && mounted) {
          const parsed = JSON.parse(rawSchedule) as Record<string, unknown>;
          const { schedule: nextSchedule, migratedFromLegacy } =
            mergeWithDefaults(parsed);
          setSchedule(nextSchedule);
          if (migratedFromLegacy) {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextSchedule));
          }
        }
        if (rawOrder && mounted) {
          const parsedOrder = JSON.parse(rawOrder) as unknown;
          setDayOrder(normalizeDayOrder(parsedOrder));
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

  const persistDayOrder = useCallback((nextOrder: DayId[]) => {
    AsyncStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(nextOrder)).catch(
      () => {
        // Non-fatal persistence error
      }
    );
  }, []);

  const reorderDays = useCallback(
    (fromIndex: number, toIndex: number) => {
      setDayOrder((prev) => {
        const next = reorderList(prev, fromIndex, toIndex);
        if (next === prev) return prev;
        persistDayOrder(next);
        return next;
      });
    },
    [persistDayOrder]
  );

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

  const reorderExercises = useCallback(
    (dayId: DayId, fromIndex: number, toIndex: number) => {
      updateSchedule((prev) => {
        const current = prev[dayId].exercises;
        const next = reorderList(current, fromIndex, toIndex);
        if (next === current) return prev;
        return {
          ...prev,
          [dayId]: {
            ...prev[dayId],
            exercises: next,
          },
        };
      });
    },
    [updateSchedule]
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
        youtubeUrls: [],
        instagramUrls: [],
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
    setDayOrder(DAY_ORDER);
    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)),
      AsyncStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(DAY_ORDER)),
    ]);
  }, [schedule]);

  return (
    <WorkoutContext.Provider
      value={{
        schedule,
        dayOrder,
        isLoading,
        reorderDays,
        reorderExercises,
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
