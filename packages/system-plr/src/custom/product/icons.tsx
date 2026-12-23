"use client";

import {
  Archive,
  AudioLines,
  BedDouble,
  BookOpen,
  Bookmark,
  BriefcaseBusiness,
  CalendarRange,
  ChartColumn,
  CodeXml,
  Dumbbell,
  Flag,
  Flame,
  GraduationCap,
  GripVertical,
  Languages,
  LibraryBig,
  ListChecks,
  Moon,
  Palette,
  PenLine,
  Pin,
  Puzzle,
  Repeat,
  Send,
  SquareKanban,
  Sprout,
  Sun,
  SunMoon,
  Sunrise,
  Target,
  Trophy,
  Undo2,
  Utensils,
} from "lucide-react";
import { createIcon } from "../../icons/icon-base.js";

/*
 * Product icons. The shared catalog in `./icons` is a fixed vocabulary that
 * every Prism system ships; these names belong to this product, so they live
 * with its own components.
 */
export const ArchiveIcon = createIcon("ArchiveIcon", Archive);
export const BedIcon = createIcon("BedIcon", BedDouble);
export const BoardIcon = createIcon("BoardIcon", SquareKanban);
export const BookIcon = createIcon("BookIcon", BookOpen);
export const BookmarkIcon = createIcon("BookmarkIcon", Bookmark);
export const BriefcaseIcon = createIcon("BriefcaseIcon", BriefcaseBusiness);
export const ChartIcon = createIcon("ChartIcon", ChartColumn);
export const ChecklistIcon = createIcon("ChecklistIcon", ListChecks);
export const CodeIcon = createIcon("CodeIcon", CodeXml);
export const DumbbellIcon = createIcon("DumbbellIcon", Dumbbell);
export const FlagIcon = createIcon("FlagIcon", Flag);
export const FlameIcon = createIcon("FlameIcon", Flame);
export const GripIcon = createIcon("GripIcon", GripVertical);
export const LanguageIcon = createIcon("LanguageIcon", Languages);
export const LibraryIcon = createIcon("LibraryIcon", LibraryBig);
export const MealIcon = createIcon("MealIcon", Utensils);
export const MoonIcon = createIcon("MoonIcon", Moon);
export const MusicIcon = createIcon("MusicIcon", AudioLines);
export const PaletteIcon = createIcon("PaletteIcon", Palette);
export const PenIcon = createIcon("PenIcon", PenLine);
export const PinIcon = createIcon("PinIcon", Pin);
export const PuzzleIcon = createIcon("PuzzleIcon", Puzzle);
export const RepeatIcon = createIcon("RepeatIcon", Repeat);
export const SendIcon = createIcon("SendIcon", Send);
export const SproutIcon = createIcon("SproutIcon", Sprout);
export const StudyIcon = createIcon("StudyIcon", GraduationCap);
export const SunIcon = createIcon("SunIcon", Sun);
export const SunMoonIcon = createIcon("SunMoonIcon", SunMoon);
export const SunriseIcon = createIcon("SunriseIcon", Sunrise);
export const TargetIcon = createIcon("TargetIcon", Target);
export const TrophyIcon = createIcon("TrophyIcon", Trophy);
export const UndoIcon = createIcon("UndoIcon", Undo2);
export const WeekIcon = createIcon("WeekIcon", CalendarRange);
