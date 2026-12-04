import Expense from "../models/Expense.js";
import Revenue from "../models/Revenue.js";
import Vehicle from "../models/Vehicle.js";

export const answerFleetQuestion = async (req, res) => {
  const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";

  if (question.length < 4 || question.length > 300) {
    return res.status(400).json({
      success: false,
      message: "Enter a question between 4 and 300 characters.",
    });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({
      success: false,
      message: "Fleet AI is not configured yet. Add OPENAI_API_KEY to the backend environment.",
    });
  }

  try {
    const userId = req.userId;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const dateFilter = { $gte: monthStart, $lt: nextMonthStart };

    const [revenueResult, expenseResult, categoryTotals, vehicleTotals, vehicles] = await Promise.all([
      Revenue.aggregate([
        { $match: { userId, date: dateFilter } },
        { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: { userId, date: dateFilter } },
        { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: { userId, date: dateFilter } },
        { $group: { _id: "$category", total: { $sum: "$amount" } } },
        { $sort: { total: -1 } },
        { $limit: 5 },
      ]),
      Expense.aggregate([
        { $match: { userId, date: dateFilter } },
        { $group: { _id: "$vehicleId", total: { $sum: "$amount" } } },
        { $sort: { total: -1 } },
        { $limit: 5 },
      ]),
      Vehicle.find({ userId }).select("_id vehicleNo status").lean(),
    ]);

    const vehicleById = new Map(vehicles.map((vehicle) => [String(vehicle._id), vehicle]));
    const fleetData = {
      period: monthStart.toLocaleString("en", { month: "long", year: "numeric" }),
      currency: "Use the currency recorded in the app; do not assume or add a currency symbol.",
      revenue: revenueResult[0]?.total || 0,
      revenueEntries: revenueResult[0]?.count || 0,
      expenses: expenseResult[0]?.total || 0,
      expenseEntries: expenseResult[0]?.count || 0,
      net: (revenueResult[0]?.total || 0) - (expenseResult[0]?.total || 0),
      expenseCategories: categoryTotals.map(({ _id, total }) => ({ category: _id || "Uncategorized", total })),
      highestExpenseVehicles: vehicleTotals.map(({ _id, total }) => ({
        vehicle: vehicleById.get(String(_id))?.vehicleNo || "Vehicle",
        total,
      })),
      vehicles: {
        total: vehicles.length,
        active: vehicles.filter((vehicle) => vehicle.status === "Active").length,
        inMaintenance: vehicles.filter((vehicle) => vehicle.status === "Maintenance").length,
        inactive: vehicles.filter((vehicle) => vehicle.status === "Inactive").length,
      },
    };

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.2,
        max_tokens: 220,
        messages: [
          {
            role: "system",
            content: "You are FleetTrack's concise fleet-data assistant. Answer only questions about the user's fleet using the supplied data. The figures cover the stated current month unless describing vehicle counts. Be clear when a figure is zero or data is unavailable. Never invent records, currency, causes, or recommendations unsupported by the data. If a question is unrelated to FleetTrack, politely say you can help with fleet performance, expenses, revenue, and vehicle status. Keep answers to 2-4 short sentences.",
          },
          {
            role: "user",
            content: `Fleet data (JSON): ${JSON.stringify(fleetData)}\n\nQuestion: ${question}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const details = await response.json().catch(() => ({}));
      console.error("OpenAI request failed:", response.status, details.error?.message || "Unknown error");
      return res.status(502).json({
        success: false,
        message: "Fleet AI could not answer right now. Please try again shortly.",
      });
    }

    const result = await response.json();
    const answer = result.choices?.[0]?.message?.content?.trim();

    if (!answer) {
      return res.status(502).json({ success: false, message: "Fleet AI returned an empty answer. Please try again." });
    }

    return res.json({ success: true, answer, period: fleetData.period });
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return res.status(504).json({ success: false, message: "Fleet AI took too long to respond. Please try again." });
    }

    console.error("Fleet AI error:", error.message);
    return res.status(500).json({ success: false, message: "Fleet AI is temporarily unavailable." });
  }
};