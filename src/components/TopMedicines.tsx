import { Paper, Typography, Box } from "@mui/material";

interface Medicine {
id?: number;
name: string;
quantity?: number;
}

interface Props {
medicines: Medicine[];
}

function TopMedicines({ medicines }: Props) {

const top = [...medicines]
.sort((a, b) => (b.quantity ?? 0) - (a.quantity ?? 0))
.slice(0, 5);

return (
<Paper sx={{ p: 2 }}> <Typography variant="h6" mb={2}>
Top Stocked Medicines </Typography>


  {top.map((m) => (
    <Box
      key={m.id}
      sx={{
        display: "flex",
        justifyContent: "space-between",
        mb: 1
      }}
    >
      <Typography>{m.name}</Typography>
      <Typography>{m.quantity}</Typography>
    </Box>
  ))}
</Paper>


);
}

export default TopMedicines;
