type OrganizationCountLabelProps = {
  count: number;
};

export const OrganizationCountLabel = ({ count }: OrganizationCountLabelProps) => (
  <span className="ml-2 text-faint tabular-nums">{count}</span>
);
