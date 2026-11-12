import { ArrowDown } from "lucide-react";

import { Avatar } from "@/shared/components/ui/Avatar";
import { Badge } from "@/shared/components/ui/Badge";
import { getAvatarInitial } from "@/shared/utils/getAvatarInitial";

import type { ISettlement } from "../../types/settlement.types";

interface PartyCardProps {
  role: "Payer" | "Payee";
  party: ISettlement["payer"];
  fallbackId: number;
  isMember: boolean;
}

const PartyCard = ({ role, party, fallbackId, isMember }: PartyCardProps) => {
  const name = party?.name ?? `User #${fallbackId}`;

  return (
    <div className="flex min-w-0 items-center gap-3 rounded-theme-lg border border-theme-border bg-theme-surface p-3.5">
      <Avatar
        src={party?.avatar}
        alt={name}
        size="md"
        fallback={getAvatarInitial(name)}
      />

      <div className="min-w-0 flex-1">
        <p className="text-xs text-theme-text-muted">{role}</p>
        <p className="truncate text-sm font-semibold text-theme-text">{name}</p>
      </div>

      {isMember && (
        <Badge size="sm" variant="soft-info">
          Member
        </Badge>
      )}
    </div>
  );
};

interface Props {
  settlement: ISettlement;
}

export const SettlementPartiesFlow = ({ settlement }: Props) => (
  <div className="grid min-w-0 grid-cols-1 items-center gap-2">
    <div className="min-w-0">
      <PartyCard
        role="Payer"
        party={settlement.payer}
        fallbackId={settlement.payerId}
        isMember={settlement.payerId === settlement.memberId}
      />
    </div>

    <span
      aria-hidden="true"
      className="flex justify-center text-theme-text-muted"
    >
      <ArrowDown size={18} />
    </span>

    <div className="min-w-0">
      <PartyCard
        role="Payee"
        party={settlement.payee}
        fallbackId={settlement.payeeId}
        isMember={settlement.payeeId === settlement.memberId}
      />
    </div>
  </div>
);
