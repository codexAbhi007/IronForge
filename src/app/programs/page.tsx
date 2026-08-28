import { ProgramsView } from "@/components/dashboard/programs-view";
import { notFound } from "next/navigation";

const isHidden = true;
export default function Page() {
  if(isHidden){
    notFound();
  }
  return <ProgramsView />;
}
