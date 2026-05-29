import { z } from "zod";

export const emailSchema = z.string().trim().email("Invalid email").max(255);
export const nameSchema = z.string().trim().min(1, "Required").max(100);

export const signUpSchema = z.object({
  fullName: nameSchema,
  email: emailSchema,
  password: z.string().min(8, "At least 8 characters").max(72),
  marketingConsent: z.boolean().optional().default(false),
});
export type SignUpInput = z.infer<typeof signUpSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Required").max(72),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const leadSchema = z.object({
  fullName: nameSchema.optional().or(z.literal("")),
  email: emailSchema,
});
export type LeadInput = z.infer<typeof leadSchema>;

export const contactSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  message: z.string().trim().min(1, "Required").max(2000, "Max 2000 characters"),
});
export type ContactInput = z.infer<typeof contactSchema>;

export const unsubscribeSchema = z.object({ email: emailSchema });
export type UnsubscribeInput = z.infer<typeof unsubscribeSchema>;