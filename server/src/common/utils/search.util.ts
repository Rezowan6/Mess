import { Op, WhereOptions } from "sequelize";

export const buildSearchCondition = <T = Record<string, unknown>>(
  fields: readonly string[],
  search?: string,
): WhereOptions<T> => {
  const normalizedSearch = search?.trim();

  if (!normalizedSearch || !fields.length) {
    return {};
  }

  return {
    [Op.or]: fields.map((field) => ({
      [field]: {
        [Op.like]: `%${normalizedSearch}%`,
      },
    })),
  } as WhereOptions<T>;
};
