import type {
  AppCommand,
  ResultForAppCommandType,
} from "@/shared/contracts/ipc/app-command-registry";
import type {
  AppQuery,
  ResultForAppQueryType,
} from "@/shared/contracts/ipc/app-query-registry";

export interface ApplicationService {
  execute<K extends AppCommand["type"]>(
    command: { [P in K]: Extract<AppCommand, { type: P }> }[K]
  ): ResultForAppCommandType<K>;
  read<K extends AppQuery["type"]>(
    query: { [P in K]: Extract<AppQuery, { type: P }> }[K]
  ): ResultForAppQueryType<K>;
}
