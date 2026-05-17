import {
  collection,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  Unsubscribe,
} from "firebase/firestore";
import { db } from "./config";

export type JobStatus = "in_progress" | "success" | "fail";

export interface TTSJob {
  id: string;
  userId: string;
  text: string;
  voice: string;
  status: JobStatus;
  audioUrl: string | null;
  durationMinutes: number | null;
  cost: number | null;
  createdAt: Date;
}

export async function createJob(
  userId: string,
  text: string,
  voice: string
): Promise<string> {
  const ref = await addDoc(collection(db, "jobs"), {
    userId,
    text,
    voice,
    status: "in_progress" as JobStatus,
    audioUrl: null,
    durationMinutes: null,
    cost: null,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateJob(
  jobId: string,
  data: Partial<Omit<TTSJob, "id">>
): Promise<void> {
  await updateDoc(doc(db, "jobs", jobId), data as Record<string, unknown>);
}

export function subscribeToUserJobs(
  userId: string,
  callback: (jobs: TTSJob[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "jobs"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snapshot) => {
    const jobs: TTSJob[] = snapshot.docs.map((d) => ({
      id: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate() ?? new Date(),
    })) as TTSJob[];
    callback(jobs);
  });
}
