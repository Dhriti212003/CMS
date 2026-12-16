import { CheckCircle2, FileEdit, Archive, CircleDot } from "lucide-react";
import type { ContentStatus } from "@/config/constants";
import { Badge } from "@/components/ui/badge";

export function StatusBadge({ status }: { status: ContentStatus | string }) {
  if (status === "PUBLISHED") {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Published
      </Badge>
    );
  }
  if (status === "DRAFT") {
    return (
      <Badge variant="warning">
        <FileEdit className="h-3 w-3" aria-hidden="true" />
        Draft
      </Badge>
    );
  }
  if (status === "ARCHIVED") {
    return (
      <Badge variant="default">
        <Archive className="h-3 w-3" aria-hidden="true" />
        Archived
      </Badge>
    );
  }
  return (
    <Badge variant="default">
      <CircleDot className="h-3 w-3" aria-hidden="true" />
      {status}
    </Badge>
  );
}
