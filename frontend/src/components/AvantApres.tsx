import { CircleX, CircleCheck } from "lucide-react";

type Props = {
  avant: string;
  apres: string;
};

function AvantApres({ avant, apres }: Props) {
  return (
    <div className="mt-3 grid gap-3 md:grid-cols-2">
      <div>
        <h4 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-red-600">
          <CircleX size={16} /> Code AVANT
        </h4>
        <pre className="overflow-x-auto rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
          {avant}
        </pre>
      </div>

      <div>
        <h4 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-green-600">
          <CircleCheck size={16} /> Code APRÈS
        </h4>
        <pre className="overflow-x-auto rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-900">
          {apres}
        </pre>
      </div>
    </div>
  );
}

export default AvantApres;