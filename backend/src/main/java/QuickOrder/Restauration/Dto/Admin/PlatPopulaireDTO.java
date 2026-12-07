package QuickOrder.Restauration.Dto.Admin;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class PlatPopulaireDTO {
    private Long id;
    private String nom;
    private Long nombreCommandes;
}