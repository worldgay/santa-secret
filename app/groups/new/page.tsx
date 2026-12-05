import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/supabase/server";
import { GroupForm } from "@/components/group-form";
import { getT } from "@/lib/i18n-server";

export default async function NewGroupPage() {
  await requireUser();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{(await getT()).groups.newTitle}</h1>
      <Card>
        <CardContent>
          <GroupForm />
        </CardContent>
      </Card>
    </div>
  );
}
