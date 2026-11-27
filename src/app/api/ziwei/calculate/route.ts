import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateZiwei } from "@/lib/ziwei/engine";
import { resolvePlaces } from "@/lib/geo/lookup";

const schema = z.object({
  name: z.string().optional(),
  year: z.number().int().min(1900).max(2100),
  month: z.number().int().min(1).max(12),
  day: z.number().int().min(1).max(31),
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59).optional(),
  gender: z.enum(["male", "female"]),
  calendarType: z.enum(["solar", "lunar"]).optional(),
  isLeapMonth: z.boolean().optional(),
  birthPlace: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  utcOffsetHours: z.number().optional(),
  useTrueSolarTime: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "参数无效", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const data = { ...parsed.data };

    if (
      data.useTrueSolarTime !== false &&
      data.birthPlace &&
      (data.longitude == null || Number.isNaN(data.longitude))
    ) {
      const places = await resolvePlaces(data.birthPlace);
      const best = places[0];
      if (!best) {
        return NextResponse.json(
          { error: `未找到出生地「${data.birthPlace}」的经纬度，请换个地名重试` },
          { status: 400 },
        );
      }
      data.latitude = best.lat;
      data.longitude = best.lng;
      data.utcOffsetHours = data.utcOffsetHours ?? best.utcOffsetHours;
      data.birthPlace = best.displayName;
    }

    if (data.useTrueSolarTime !== false && data.calendarType !== "lunar" && data.longitude == null) {
      return NextResponse.json(
        { error: "真太阳时需要出生地或经度，请填写出生地" },
        { status: 400 },
      );
    }

    const chart = calculateZiwei({
      ...data,
      useTrueSolarTime: data.useTrueSolarTime !== false,
    });
    return NextResponse.json({ chart });
  } catch (error) {
    const message = error instanceof Error ? error.message : "排盘失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
