import { Tabs, TabsList, TabsTrigger } from '@cargo-ai/ui/primitives/tabs';

type ViewTabsProps<View extends string> = {
  views: Array<{ view: View; label: string }>;
  activeView: View;
  onChange: (view: View) => void;
};

export const ViewTabs = <View extends string>({
  views,
  activeView,
  onChange
}: ViewTabsProps<View>) => (
  <Tabs className="max-w-full" value={activeView} onValueChange={(view) => onChange(view as View)}>
    <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden">
      {views.map(({ view, label }) => (
        <TabsTrigger key={view} value={view}>
          {label}
        </TabsTrigger>
      ))}
    </TabsList>
  </Tabs>
);
