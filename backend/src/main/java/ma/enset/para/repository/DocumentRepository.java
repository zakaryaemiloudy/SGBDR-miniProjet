package ma.enset.para.repository;

import ma.enset.para.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentRepository extends JpaRepository<Document, Long> {
    List<Document> findByActivite_IdActivite(Long idActivite);

    List<Document> findByClub_IdClub(Long idClub);
}
