import handler from "vinext/server/fetch-handler";
export { StudyRoom } from "../study-room";

export default {
  fetch(request: Request, env: any, ctx: ExecutionContext) {
    return handler.fetch(request, env, ctx);
  },
};
