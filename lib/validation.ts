import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Invalid email format");

const optionalNameSchema = z.preprocess(
  (value) => {
    if (typeof value !== "string") {
      return value;
    }

    const normalizedValue = value.trim();
    return normalizedValue === "" ? undefined : normalizedValue;
  },
  z.string().min(2, "Name must be at least 2 characters").optional()
);

export const registerSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  name: optionalNameSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const createMangaSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  coverImage: z.string().url("Invalid cover image URL").optional(),
  author: z.string().optional(),
  genre: z.string().optional(),
});

export const updateMangaSchema = createMangaSchema.partial();

export const createChapterSchema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string().min(1, "Content is required"),
  orderIndex: z.number().int().min(1, "Order index must be a positive integer"),
  isPreview: z.boolean().optional().default(false),
});

export const updateChapterSchema = createChapterSchema.partial();

export const upgradeSubscriptionSchema = z.object({
  plan: z.enum(["FREE", "PREMIUM"]),
});

export const billingCheckoutSchema = z.object({
  plan: z.literal("PREMIUM").default("PREMIUM"),
});

export const billingConfirmSchema = z.object({
  sessionId: z.string().min(1, "Session id is required"),
});
