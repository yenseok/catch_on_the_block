package com.cob.twenty.common.animal.repository;

import com.cob.twenty.common.animal.entity.AnimalModel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AnimalModelRepository extends JpaRepository<AnimalModel, Long> {
}
