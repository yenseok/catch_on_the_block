package com.cob.twenty.domain.model.repository;

import com.cob.twenty.domain.model.entity.AnimalModel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AnimalModelRepository extends JpaRepository<AnimalModel, Long> {
    Optional<AnimalModel> findById(Long id);
}
