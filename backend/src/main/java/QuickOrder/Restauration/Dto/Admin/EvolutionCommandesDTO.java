package QuickOrder.Restauration.Dto.Admin;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.time.LocalDate;

@Data
@AllArgsConstructor
public class EvolutionCommandesDTO {
    private LocalDate date;
    private Long nombreCommandes;
}