import type { TableColumn } from "@/shared/components/ui/Table";

import type { ITenantMember } from "../types/userManagement.types";

import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import { MemberActions } from "../components/MemberActions";
import { MemberRole } from "../components/MemberRole";
import { MemberStatus } from "../components/MemberStatus";
import { useMemberTablePermissions } from "./member.columns.permission";

export const useMemberColumns = (): TableColumn<ITenantMember>[] => {
  const { canViewActions } = useMemberTablePermissions();

  const columns: TableColumn<ITenantMember>[] = [
    {
      key: "name",
      title: "Name",
      className: "sm:text-md",
      render: (member) => (
        <MemberAvatar name={member?.user?.name} avatar={member?.user?.avatar} />
      ),
    },

    {
      key: "email",
      title: "Email",
      hideOnMobile: true,
      className: "text-sm",
      render: (member) => member.user.email,
    },

    {
      key: "role",
      title: "Role",
      align: "center",
      render: (member) => <MemberRole role={member.role} />,
    },

    {
      key: "status",
      title: "Status",
      align: "center",
      render: (member) => <MemberStatus status={member.status} />,
    },
  ];

  if (canViewActions) {
    columns.push({
      key: "actions",
      title: "Actions",
      align: "center",
      className: "w-20 md:w-auto",
      render: (member) => <MemberActions member={member} />,
    });
  }

  return columns;
};
