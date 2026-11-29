import { createMemoryStore } from "./memoryStore";
import { describeLayerStoreContract } from "./storeContract";

describeLayerStoreContract("memory", async () => createMemoryStore());
