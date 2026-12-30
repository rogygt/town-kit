// Used when only the people of the kit are shown.
import { PEOPLE } from "../../people";
import { film } from "../film";
export default film({ title: "People", shots: { empty: 1 }, cast: PEOPLE, build: () => ({ empty: { camera: () => ({ from: [0, 1, 4], to: [0, 1, 0] }) } }) });
