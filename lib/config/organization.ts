/** Prisma ignores an undefined filter, so a missing id would select every business in the shared database. */
export function requireOrganizationId(): string {
   const id = process.env.ORGANIZATION_ID?.trim();
   if (!id) throw new Error('ORGANIZATION_ID is not configured');
   return id;
}
