// Study adapter for the sibling Git Warp checkout, in-memory persistence only.
import { installDefaultRuntimeHostNodePorts } from "../../../../git-warp/src/application/RuntimeHostNodeDefaults.ts";
import { openMemoryRuntimeHostProduct } from "../../../../git-warp/test/helpers/MemoryRuntimeHost.ts";
import Store from "../../../../git-warp/test/helpers/InMemoryGraphAdapter.ts";

export async function openClaims() {
  installDefaultRuntimeHostNodePorts();
  const graph = await openMemoryRuntimeHostProduct({
    persistence: new Store(),
    graphName: "counterpoint",
    writerId: "parser",
  });
  await graph.materialize();
  return graph;
}
