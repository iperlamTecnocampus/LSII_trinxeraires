package com.tecnocampus.LS2.protube_back.persistence;

import com.tecnocampus.LS2.protube_back.model.View;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ViewRepository extends JpaRepository<View, Long> {

    long countByVideoUuid(UUID videoUuid);

    List<View> findByVideoUuidOrderByTimestampAsc(UUID videoUuid);
}
