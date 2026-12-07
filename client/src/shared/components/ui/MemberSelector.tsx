import {
  Controller,
  useFormContext,
  type FieldValues,
  type Path,
} from "react-hook-form";

import { Avatar } from "@/shared/components/ui/Avatar";
import { Checkbox } from "@/shared/components/ui/Checkbox";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { useSearchParamsOnly } from "@/shared/hooks/useSearchParams";
import { getAvatarInitial } from "@/shared/utils/getAvatarInitial";
import { useTenantMembers } from "@/modules/user-management/hooks/useTenantMembers";

type MemberId = number;
const SEARCH_PLACEHOLDERS = ["member name", "email"];

type BaseProps<T extends FieldValues> = {
  name: Path<T>;
  label?: string;
};

type SingleSelectProps = {
  multiple?: false;
  showSelectAll?: never;
};

type MultiSelectProps = {
  multiple: true;
  showSelectAll?: boolean;
};

type MemberSelectorProps<T extends FieldValues> = BaseProps<T> &
  (SingleSelectProps | MultiSelectProps);

export const MemberSelector = <T extends FieldValues>({
  name,
  label = "Select Member",
  multiple = false,
  showSelectAll = false,
}: MemberSelectorProps<T>) => {
  const { search, handleSearch } = useSearchParamsOnly({
    key: "memberSearch",
  });
  const { control } = useFormContext<T>();

  const { members, isInitialLoading, isFetchingInBackground } =
    useTenantMembers(search);

  const currentPageIds: MemberId[] = members.map((member) => member.user.id);
  const emptyListMessage = isFetchingInBackground
    ? "Searching members..."
    : isInitialLoading
      ? "Loading members..."
      : "No members found";

  return (
    <div className="space-y-3">
      <h3 className="font-medium">{label}</h3>
      <SearchInput
        value={search}
        onChange={handleSearch}
        placeholderTexts={SEARCH_PLACEHOLDERS}
        debounce={false}
      />

      <Controller
        name={name}
        control={control}
        render={({ field, fieldState }) => {
          const value = field.value as MemberId | MemberId[] | undefined;
          const selectedIds: MemberId[] = Array.isArray(value) ? value : [];

          const isSelected = (userId: MemberId) =>
            multiple ? selectedIds.includes(userId) : value === userId;

          const allSelected =
            currentPageIds.length > 0 &&
            currentPageIds.every((id) => selectedIds.includes(id));

          const handleToggleAll = () => {
            if (allSelected) {
              field.onChange(
                selectedIds.filter((id) => !currentPageIds.includes(id)),
              );
            } else {
              field.onChange([...new Set([...selectedIds, ...currentPageIds])]);
            }
          };

          const handleToggleOne = (userId: MemberId, checked: boolean) => {
            if (!multiple) {
              field.onChange(userId);
              return;
            }

            field.onChange(
              checked
                ? [...selectedIds, userId]
                : selectedIds.filter((id) => id !== userId),
            );
          };

          return (
            <>
              {multiple && showSelectAll && (
                <label className="mb-2 flex w-fit cursor-pointer items-center gap-2 text-sm font-medium hover:opacity-80">
                  <Checkbox
                    checked={allSelected}
                    disabled={currentPageIds.length === 0}
                    onChange={handleToggleAll}
                  />
                  {allSelected ? "Deselect All" : "Select All"}
                </label>
              )}

              <div
                className="relative min-h-70 max-h-70 space-y-2 overflow-y-auto rounded-theme-md border border-theme-border p-3"
                aria-busy={isFetchingInBackground}
              >
                {members.length === 0 && (
                  <p className="text-sm text-theme-text-muted">
                    {emptyListMessage}
                  </p>
                )}

                {members.map((member) => {
                  const userId: MemberId = member.user.id;
                  const selected = isSelected(userId);

                  return (
                    <label
                      key={userId}
                      className={`flex cursor-pointer items-center gap-3 rounded-theme-lg px-2 py-1 transition`}
                    >
                      <Avatar
                        size="xs"
                        src={member.user.avatar}
                        fallback={getAvatarInitial(member.user.name)}
                      />
                      <Checkbox
                        checked={selected}
                        onChange={(checked) =>
                          handleToggleOne(userId, Boolean(checked))
                        }
                      />

                      <div>
                        <p
                          className={`font-medium ${
                            selected ? "text-theme-text" : "text-theme-text"
                          }`}
                        >
                          {member.user.name}
                        </p>
                        <p className="text-sm text-theme-text-muted">
                          {member.user.email}
                        </p>
                      </div>
                    </label>
                  );
                })}

                {isFetchingInBackground && members.length > 0 && (
                  <p
                    className="pointer-events-none absolute bottom-3 right-3 rounded-theme-md bg-theme-card px-2 py-1 text-xs text-theme-text-muted shadow-theme-sm"
                    role="status"
                    aria-live="polite"
                  >
                    Searching members...
                  </p>
                )}
              </div>

              {fieldState.error?.message && (
                <p className="text-sm text-theme-danger">
                  {fieldState.error.message}
                </p>
              )}
            </>
          );
        }}
      />
    </div>
  );
};
