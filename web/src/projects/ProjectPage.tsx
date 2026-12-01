import { data, Link, Outlet, useFetcher, useLoaderData, useRouteLoaderData, type LoaderFunctionArgs } from "react-router";
import type { accountLoader } from "../account/AccountLayout";
import { api } from "../api/client";
import type { Member, Project, Task } from "../api/types";
import { Delete } from "../tasks/Delete";
import { NewTask } from "../tasks/NewTask";
import { Rename } from "../tasks/Rename";
import styles from "./style/ProjectPage.module.scss";
import { DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { TaskCells, TaskRow } from "./TaskRow";
import { inOrderSent, neighboursAfterDrop } from "../tasks/order";
import { dragInstructions, dragWords, roleWords } from "../tasks/words";
import { InviteMember } from "./InviteMember";
import { Transfer } from "./Transfer";
import { BeingDeleted } from "./BeingDeleted";
import { DeleteProject } from "./DeleteProject";

export async function projectLoader({ params }: LoaderFunctionArgs) {
    const { projects } = await api<{ projects: Project[] }>("GET", "/projects");
    const project = projects.find((project) => project.id === params.projectId);
    if (!project) {
        throw data(null, { status: 404 });
    }

    // Only its Lead sees a project being deleted, and the API would answer its tasks with none: so
    // nothing more is asked, and the page shows its banner
    if (project.deletion_scheduled_at) {
        return { project, tasks: [], members: [] };
    }


    // Both at once: neither needs the other's answer
    const [{ tasks }, { members }] = await Promise.all([
        api<{ tasks: Task[] }>("GET", `/projects/${project.id}/tasks`),
        api<{ members: Member[] }>("GET", `/projects/${project.id}/members`),
    ]);
    return { project, tasks, members };
}

export function ProjectPage() {
    const { project, tasks, members } = useLoaderData<typeof projectLoader>();
    const fetcher = useFetcher<{ refusal?: string } | null>();
    const account = useRouteLoaderData<typeof accountLoader>("account");
    // The mouse picks a row up by its handle; so does the keyboard, and its arrows move it one row
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    // While a move is on its way, the order being sent; otherwise the server's. So a refused move
    // goes back to its place when the page's data reloads
    const sending = fetcher.formData;
    const shown = sending
        ? inOrderSent(tasks, sending.get("taskId"), sending.get("afterTaskId"), sending.get("beforeTaskId"))
        : tasks;

    // A drop sends the task, and the tasks now above and below it
    function dropTask({ active, over }: DragEndEvent) {
        if (!over || active.id === over.id) {
            return;
        }
        const ids = shown.map((task) => task.id);
        const { above, below } = neighboursAfterDrop(ids, String(active.id), String(over.id));
        fetcher.submit(
            { intent: "move-task", taskId: String(active.id), afterTaskId: above, beforeTaskId: below },
            { method: "put" }
        );
    }

    if (project.deletion_scheduled_at) {
        return <BeingDeleted projectId={project.id} projectName={project.name} scheduledFor={project.deletion_scheduled_at} />;
    }


    return (
        <>
            <p>
                <Link to="/">All projects</Link>
            </p>
            <h1>{project.name}</h1>
            {project.role === "lead" && (
                <Rename key={project.id} field="name" label="Name" current={project.name} blankWords="Give the project a name" />
            )}

            <h2>Tasks</h2>
            {/* Only the Lead creates tasks: the API refuses anyone else */}
            {project.role === "lead" && <NewTask />}
            {fetcher.data?.refusal && <p role="alert">{fetcher.data.refusal}</p>}
            {tasks.length === 0 ? (
                <p>No tasks yet</p>
            ) : project.role === "lead" ? (
                <DndContext
                    sensors={sensors}
                    onDragEnd={dropTask}
                    accessibility={{
                        announcements: dragWords(shown),
                        screenReaderInstructions: { draggable: dragInstructions },
                    }}
                >
                    <TaskTable tasks={shown} members={members} canMove />
                </DndContext>
            ) : (
                // The order is the Lead's: the API refuses anyone else's move, so there is nothing to drag
                <TaskTable tasks={shown} members={members} canMove={false} />
            )}

            {/* The task opened from the list, if one is: /projects/7/tasks/3 */}
            <Outlet />

            <h2 id="members">Members</h2>
            <ul aria-labelledby="members" className={styles.members}>
                {members.map((member) => (
                        <li key={member.membership_id}>
                        <span>
                            {member.email}, {roleWords(member.role)}
                        </span>
                        {/* The Lead removes anyone but themselves; anyone else can only leave. Either
                            way the API hands their tasks back to nobody */}
                        {project.role === "lead" && member.role !== "lead" && (
                            <Delete
                                label="Remove"
                                spoken={`Remove ${member.email}`}
                                confirm="Remove"
                                question={`Remove ${member.email} from ${project.name}? Their tasks go back to nobody.`}
                                fields={{ intent: "remove-member", userId: member.user_id }}
                            />
                        )}
                        {project.role !== "lead" && member.user_id === account?.user.id && (
                            <Delete
                                label="Leave project"
                                confirm="Leave"
                                question={`Leave ${project.name}? Your tasks go back to nobody.`}
                                fields={{ intent: "leave", userId: member.user_id }}
                            />
                        )}
                    </li>
                ))}
            </ul>
            {/* Only the Lead invites: the API refuses anyone else */}
            {project.role === "lead" && <InviteMember />}
            {/* Only the Lead hands over, and only to someone already in the project */}
            {project.role === "lead" && members.some((member) => member.role !== "lead") && (
                <Transfer projectName={project.name} associates={members.filter((member) => member.role !== "lead")} />
            )}
            {/* Only the Lead exports. A plain link, not the router's: it is a file to save, not a page */}
            {project.role === "lead" && (
                <p>
                    <a href={`/api/projects/${project.id}/export`} download>
                        Export CSV
                    </a>
                </p>
            )}
            {/* Only the Lead deletes: the API refuses anyone else */}
            {project.role === "lead" && <DeleteProject projectName={project.name} />}
        </>
    );
}

// The project's tasks, in the order given. The Lead's rows start with a handle to move them, inside the
// page's DndContext; an Associate's rows are the task alone
function TaskTable({ tasks, members, canMove }: { tasks: Task[]; members: Member[]; canMove: boolean }) {
    return (
        <table className={styles.tasks}>
            <thead>
                <tr>
                    {canMove && <th scope="col">Move</th>}
                    <th scope="col">Task</th>
                    <th scope="col">Status</th>
                    <th scope="col">Priority</th>
                    <th scope="col">Due</th>
                    <th scope="col">Assigned to</th>
                </tr>
            </thead>
            <tbody>
                {canMove ? (
                    <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
                        {tasks.map((task) => (
                            <TaskRow key={task.id} task={task} members={members} />
                        ))}
                    </SortableContext>
                ) : (
                    tasks.map((task) => (
                        <tr key={task.id}>
                            <TaskCells task={task} members={members} />
                        </tr>
                    ))
                )}
            </tbody>
        </table>
    );
}