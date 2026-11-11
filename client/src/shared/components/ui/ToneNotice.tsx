import { TONE_STYLES, type ToneName } from "@/shared/constants/tone.constants";
import { cn } from "@/shared/utils/cn";

interface Props {
  tone: ToneName;
  title: string;
  description: string;
}

export const ToneNotice = ({ tone, title, description }: Props) => {
  const { box, icon, Icon } = TONE_STYLES[tone];

  return (
    <div
      role="status"
      className={cn("flex items-start gap-3 rounded-theme-lg border p-4", box)}
    >
      <Icon
        size={20}
        aria-hidden="true"
        className={cn("mt-0.5 shrink-0", icon)}
      />

      <div className="min-w-0">
        <p className="text-sm font-semibold text-theme-text">{title}</p>

        <p className="mt-0.5 wrap-break-word text-sm leading-5 text-theme-text-muted">
          {description}
        </p>
      </div>
    </div>
  );
};
