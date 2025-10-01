import { NextResponse } from "next/server"

const YOUTUBE_API_KEY = "AIzaSyDCqiDn0-H9zjnC3xw02bF931quai3ZBrU"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get("q")

  if (!query) {
    return NextResponse.json({ error: "Query parameter is required" }, { status: 400 })
  }

  try {
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(
        query,
      )}&type=video&maxResults=10&key=${YOUTUBE_API_KEY}`,
    )

    if (!response.ok) {
      throw new Error("YouTube API request failed")
    }

    const data = await response.json()

    const results = data.items.map((item: any) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      artist: item.snippet.channelTitle,
      thumbnail: item.snippet.thumbnails.medium.url,
    }))

    return NextResponse.json({ results })
  } catch (error) {
    console.error("Error searching YouTube:", error)
    return NextResponse.json({ error: "Failed to search YouTube" }, { status: 500 })
  }
}
