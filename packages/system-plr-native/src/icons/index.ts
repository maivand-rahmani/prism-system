/**
 * The fifty canonical icons. Each glyph is imported from its own module: an
 * application bundles only what the package lists here, never the whole library.
 */
import ArrowDownGlyph from "lucide-react-native/icons/arrow-down";
import ArrowLeftGlyph from "lucide-react-native/icons/arrow-left";
import ArrowRightGlyph from "lucide-react-native/icons/arrow-right";
import ArrowUpGlyph from "lucide-react-native/icons/arrow-up";
import BellGlyph from "lucide-react-native/icons/bell";
import CalendarGlyph from "lucide-react-native/icons/calendar";
import CheckGlyph from "lucide-react-native/icons/check";
import ChevronDownGlyph from "lucide-react-native/icons/chevron-down";
import ChevronLeftGlyph from "lucide-react-native/icons/chevron-left";
import ChevronRightGlyph from "lucide-react-native/icons/chevron-right";
import ChevronUpGlyph from "lucide-react-native/icons/chevron-up";
import CircleCheckGlyph from "lucide-react-native/icons/circle-check";
import CircleExclamationPointGlyph from "lucide-react-native/icons/circle-exclamation-point";
import CircleQuestionMarkGlyph from "lucide-react-native/icons/circle-question-mark";
import ClockGlyph from "lucide-react-native/icons/clock";
import CopyGlyph from "lucide-react-native/icons/copy";
import DownloadGlyph from "lucide-react-native/icons/download";
import EllipsisGlyph from "lucide-react-native/icons/ellipsis";
import EllipsisVerticalGlyph from "lucide-react-native/icons/ellipsis-vertical";
import ExternalLinkGlyph from "lucide-react-native/icons/external-link";
import EyeGlyph from "lucide-react-native/icons/eye";
import EyeOffGlyph from "lucide-react-native/icons/eye-off";
import FileGlyph from "lucide-react-native/icons/file";
import FolderGlyph from "lucide-react-native/icons/folder";
import FunnelGlyph from "lucide-react-native/icons/funnel";
import HeartGlyph from "lucide-react-native/icons/heart";
import HouseGlyph from "lucide-react-native/icons/house";
import ImageGlyph from "lucide-react-native/icons/image";
import InfoGlyph from "lucide-react-native/icons/info";
import LinkGlyph from "lucide-react-native/icons/link";
import LoaderCircleGlyph from "lucide-react-native/icons/loader-circle";
import LockGlyph from "lucide-react-native/icons/lock";
import LockOpenGlyph from "lucide-react-native/icons/lock-open";
import LogOutGlyph from "lucide-react-native/icons/log-out";
import MailGlyph from "lucide-react-native/icons/mail";
import MenuGlyph from "lucide-react-native/icons/menu";
import MinusGlyph from "lucide-react-native/icons/minus";
import PencilGlyph from "lucide-react-native/icons/pencil";
import PlusGlyph from "lucide-react-native/icons/plus";
import RefreshCwGlyph from "lucide-react-native/icons/refresh-cw";
import SearchGlyph from "lucide-react-native/icons/search";
import SettingsGlyph from "lucide-react-native/icons/settings";
import ShareGlyph from "lucide-react-native/icons/share";
import StarGlyph from "lucide-react-native/icons/star";
import TrashGlyph from "lucide-react-native/icons/trash";
import TriangleExclamationPointGlyph from "lucide-react-native/icons/triangle-exclamation-point";
import UploadGlyph from "lucide-react-native/icons/upload";
import UserGlyph from "lucide-react-native/icons/user";
import UsersGlyph from "lucide-react-native/icons/users";
import XGlyph from "lucide-react-native/icons/x";

import { createIcon } from "./create-icon.js";

/** Navigation: move or point left. */
export const ArrowLeftIcon = createIcon("ArrowLeftIcon", ArrowLeftGlyph);

/** Navigation: move or point right. */
export const ArrowRightIcon = createIcon("ArrowRightIcon", ArrowRightGlyph);

/** Navigation: move or point up. */
export const ArrowUpIcon = createIcon("ArrowUpIcon", ArrowUpGlyph);

/** Navigation: move or point down. */
export const ArrowDownIcon = createIcon("ArrowDownIcon", ArrowDownGlyph);

/** Navigation: previous or collapse left. */
export const ChevronLeftIcon = createIcon("ChevronLeftIcon", ChevronLeftGlyph);

/** Navigation: next or expand right. */
export const ChevronRightIcon = createIcon("ChevronRightIcon", ChevronRightGlyph);

/** Navigation: collapse or move up. */
export const ChevronUpIcon = createIcon("ChevronUpIcon", ChevronUpGlyph);

/** Navigation: expand or move down. */
export const ChevronDownIcon = createIcon("ChevronDownIcon", ChevronDownGlyph);

/** Navigation: open a menu. */
export const MenuIcon = createIcon("MenuIcon", MenuGlyph);

/** Navigation: the home destination. The Lucide glyph is `House`; the Prism name stays `Home`. */
export const HomeIcon = createIcon("HomeIcon", HouseGlyph);

/** Action: add or create. */
export const PlusIcon = createIcon("PlusIcon", PlusGlyph);

/** Action: remove or decrease. */
export const MinusIcon = createIcon("MinusIcon", MinusGlyph);

/** Action: dismiss. `X` is deliberately distinct from the circled Error state. */
export const CloseIcon = createIcon("CloseIcon", XGlyph);

/** Action: confirm a choice. The bare check is distinct from the circled Success state. */
export const CheckIcon = createIcon("CheckIcon", CheckGlyph);

/** Action: search or find. */
export const SearchIcon = createIcon("SearchIcon", SearchGlyph);

/** Action: filter a list. The Lucide glyph is `Funnel`. */
export const FilterIcon = createIcon("FilterIcon", FunnelGlyph);

/** Action: open settings or preferences. */
export const SettingsIcon = createIcon("SettingsIcon", SettingsGlyph);

/** Action: edit or rename. The Lucide glyph is `Pencil`. */
export const EditIcon = createIcon("EditIcon", PencilGlyph);

/** Action: delete or discard. */
export const TrashIcon = createIcon("TrashIcon", TrashGlyph);

/** Action: copy to the clipboard. */
export const CopyIcon = createIcon("CopyIcon", CopyGlyph);

/** Files: download or save locally. */
export const DownloadIcon = createIcon("DownloadIcon", DownloadGlyph);

/** Files: upload or send. */
export const UploadIcon = createIcon("UploadIcon", UploadGlyph);

/** Files: share with another destination. */
export const ShareIcon = createIcon("ShareIcon", ShareGlyph);

/** Files: a link or URL. */
export const LinkIcon = createIcon("LinkIcon", LinkGlyph);

/** Files: open in another context or window. */
export const ExternalLinkIcon = createIcon("ExternalLinkIcon", ExternalLinkGlyph);

/** Files: a single document. */
export const FileIcon = createIcon("FileIcon", FileGlyph);

/** Files: a folder or collection. */
export const FolderIcon = createIcon("FolderIcon", FolderGlyph);

/** Files: an image or media asset. */
export const ImageIcon = createIcon("ImageIcon", ImageGlyph);

/** Files: a date or schedule. */
export const CalendarIcon = createIcon("CalendarIcon", CalendarGlyph);

/** Files: a time or duration. */
export const ClockIcon = createIcon("ClockIcon", ClockGlyph);

/** Feedback: neutral information. */
export const InfoIcon = createIcon("InfoIcon", InfoGlyph);

/** Feedback: help or an explanation. The Lucide glyph is `CircleQuestionMark`. */
export const HelpIcon = createIcon("HelpIcon", CircleQuestionMarkGlyph);

/** Feedback: a warning that is not a failure. The Lucide glyph is `TriangleExclamationPoint`. */
export const WarningIcon = createIcon("WarningIcon", TriangleExclamationPointGlyph);

/** Feedback: an error. The circled exclamation stays distinct from the Close `X`. The Lucide glyph is `CircleExclamationPoint`. */
export const ErrorIcon = createIcon("ErrorIcon", CircleExclamationPointGlyph);

/** Feedback: a completed state. The circled check stays distinct from the bare Check action. */
export const SuccessIcon = createIcon("SuccessIcon", CircleCheckGlyph);

/** Feedback: pending work. The glyph is static by default; add the `maivand-plr-icon-spin` class only when motion is appropriate, and it is removed under reduced motion. */
export const LoadingIcon = createIcon("LoadingIcon", LoaderCircleGlyph);

/** Feedback: show or reveal content. */
export const EyeIcon = createIcon("EyeIcon", EyeGlyph);

/** Feedback: hide or conceal content. */
export const EyeOffIcon = createIcon("EyeOffIcon", EyeOffGlyph);

/** Feedback: locked or read-only. */
export const LockIcon = createIcon("LockIcon", LockGlyph);

/** Feedback: unlocked or editable. The Lucide glyph is `LockOpen`. */
export const UnlockIcon = createIcon("UnlockIcon", LockOpenGlyph);

/** Interface: a person or account. */
export const UserIcon = createIcon("UserIcon", UserGlyph);

/** Interface: a group or team. */
export const UsersIcon = createIcon("UsersIcon", UsersGlyph);

/** Interface: email or a message. */
export const MailIcon = createIcon("MailIcon", MailGlyph);

/** Interface: notifications or alerts. */
export const BellIcon = createIcon("BellIcon", BellGlyph);

/** Interface: a favourite or appreciation. */
export const HeartIcon = createIcon("HeartIcon", HeartGlyph);

/** Interface: a rating or favourite. */
export const StarIcon = createIcon("StarIcon", StarGlyph);

/** Interface: more actions in a horizontal row. The Lucide glyph is `Ellipsis`. */
export const MoreHorizontalIcon = createIcon("MoreHorizontalIcon", EllipsisGlyph);

/** Interface: more actions in a vertical row. The Lucide glyph is `EllipsisVertical`. */
export const MoreVerticalIcon = createIcon("MoreVerticalIcon", EllipsisVerticalGlyph);

/** Interface: refresh or reload. The Lucide glyph is `RefreshCw`. */
export const RefreshIcon = createIcon("RefreshIcon", RefreshCwGlyph);

/** Interface: sign out or leave an account. */
export const LogOutIcon = createIcon("LogOutIcon", LogOutGlyph);
