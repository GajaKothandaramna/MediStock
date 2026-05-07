import {
LineChart,
Line,
XAxis,
YAxis,
Tooltip,
ResponsiveContainer,
CartesianGrid
} from "recharts";
import { Paper, Typography } from "@mui/material";

interface Sale {
id: number;
quantity: number;
saleDate: string;
}

interface Props {
sales: Sale[];
}

function SalesChart({ sales }: Props) {

const chartData = sales.map((s) => ({
date: new Date(s.saleDate).toLocaleDateString(),
quantity: s.quantity
}));

return (
<Paper sx={{ p: 2 }}> <Typography variant="h6" mb={2}>
Sales Trend </Typography>


  <ResponsiveContainer width="100%" height={250}>
    <LineChart data={chartData}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="date" />
      <YAxis />
      <Tooltip />
      <Line
        type="monotone"
        dataKey="quantity"
        stroke="#14b8a6"
        strokeWidth={3}
      />
    </LineChart>
  </ResponsiveContainer>
</Paper>


);
}

export default SalesChart;
