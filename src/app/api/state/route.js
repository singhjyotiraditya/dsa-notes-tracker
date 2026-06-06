import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET() {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 200 });
    }

    const client = await clientPromise;
    const db = client.db("dsa-tracker");
    const collection = db.collection("state");

    const doc = await collection.findOne({ _id: "global_state" });
    return NextResponse.json({ state: doc?.state || null });
  } catch (error) {
    console.error("Failed to load state from MongoDB:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    if (!process.env.MONGODB_URI) {
      return NextResponse.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 200 });
    }

    const { state } = await request.json();
    if (!state) {
      return NextResponse.json({ error: "No state provided" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("dsa-tracker");
    const collection = db.collection("state");

    // Upsert the state document with _id "global_state"
    await collection.updateOne(
      { _id: "global_state" },
      { $set: { state, updatedAt: Date.now() } },
      { upsert: true }
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to save state to MongoDB:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
