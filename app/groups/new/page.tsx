import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/supabase/server";
import { GroupForm } from "@/components/group-form";

export default async function NewGroupPage() {
  await requireUser();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Новая группа 🎄</h1>
      <Card>
        <CardContent>
          <GroupForm />
        </CardContent>
      </Card>
    </div>
  );
}
